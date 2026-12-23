import { normalizeSenderName } from "./message-rules";
import { DEFAULT_CARD_THEME, resolveCardTheme, type CardTheme } from "./themes";

export type EncryptedValue = {
  ciphertext: string;
  iv: string;
};

export type MessagePayload = {
  version: 1;
  html: string;
  attachments: Array<{
    id: string;
    name: string;
    type: string;
  }>;
  /** Optional Sender display name or sign-off; absent means anonymous. */
  sender?: string;
  /** Card Theme; absent means the neutral default. */
  theme?: CardTheme;
};

/**
 * Builds the plaintext payload that is encrypted in the browser. A blank
 * Sender attribution is omitted entirely, so anonymous messages are identical
 * to messages created before attribution existed. The neutral Card Theme is
 * likewise omitted.
 */
export function createMessagePayload(input: {
  html: string;
  attachments: Array<{ id: string; name: string; type: string }>;
  sender?: string;
  theme?: CardTheme;
}): MessagePayload {
  const sender = normalizeSenderName(input.sender);
  const theme = resolveCardTheme(input.theme);
  return {
    version: 1,
    html: input.html,
    attachments: input.attachments.map(({ id, name, type }) => ({ id, name, type })),
    ...(sender ? { sender } : {}),
    ...(theme !== DEFAULT_CARD_THEME ? { theme } : {}),
  };
}

export function copyToArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  return buffer;
}

export function encodeBase64Url(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

export function decodeBase64Url(value: string): Uint8Array {
  const base64 = value.replaceAll("-", "+").replaceAll("_", "/");
  const binary = atob(base64 + "=".repeat((4 - (base64.length % 4)) % 4));
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

export function createEncryptionKey(): string {
  return encodeBase64Url(crypto.getRandomValues(new Uint8Array(32)));
}

export function createRandomId(): string {
  return encodeBase64Url(crypto.getRandomValues(new Uint8Array(12)));
}

export async function hashCapabilityToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    copyToArrayBuffer(new TextEncoder().encode(token)),
  );
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

async function importEncryptionKey(encodedKey: string): Promise<CryptoKey> {
  const rawKey = decodeBase64Url(encodedKey);
  if (rawKey.byteLength !== 32) throw new Error("This message link is invalid.");
  return crypto.subtle.importKey("raw", copyToArrayBuffer(rawKey), "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);
}

export async function encryptText(
  key: string,
  value: string,
): Promise<EncryptedValue> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encryptionKey = await importEncryptionKey(key);
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: copyToArrayBuffer(iv) },
    encryptionKey,
    copyToArrayBuffer(new TextEncoder().encode(value)),
  );
  return {
    ciphertext: encodeBase64Url(new Uint8Array(ciphertext)),
    iv: encodeBase64Url(iv),
  };
}

export async function decryptText(
  key: string,
  encrypted: EncryptedValue,
): Promise<string> {
  const encryptionKey = await importEncryptionKey(key);
  const plaintext = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: copyToArrayBuffer(decodeBase64Url(encrypted.iv)) },
    encryptionKey,
    copyToArrayBuffer(decodeBase64Url(encrypted.ciphertext)),
  );
  return new TextDecoder().decode(plaintext);
}

export async function encryptFile(
  key: string,
  file: File,
): Promise<Uint8Array> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encryptionKey = await importEncryptionKey(key);
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: copyToArrayBuffer(iv) },
    encryptionKey,
    await file.arrayBuffer(),
  );
  const result = new Uint8Array(iv.byteLength + ciphertext.byteLength);
  result.set(iv);
  result.set(new Uint8Array(ciphertext), iv.byteLength);
  return result;
}

export async function decryptFile(
  key: string,
  encrypted: ArrayBuffer,
): Promise<Uint8Array> {
  const bytes = new Uint8Array(encrypted);
  if (bytes.byteLength <= 28) throw new Error("An attachment is invalid.");
  const iv = bytes.slice(0, 12);
  const ciphertext = bytes.slice(12);
  const encryptionKey = await importEncryptionKey(key);
  const plaintext = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: copyToArrayBuffer(iv) },
    encryptionKey,
    copyToArrayBuffer(ciphertext),
  );
  return new Uint8Array(plaintext);
}

export function validateMessagePayload(value: unknown): MessagePayload {
  if (
    typeof value !== "object" ||
    value === null ||
    !("version" in value) ||
    value.version !== 1 ||
    !("html" in value) ||
    typeof value.html !== "string" ||
    !("attachments" in value) ||
    !Array.isArray(value.attachments)
  ) {
    throw new Error("This message content is invalid.");
  }
  if (value.attachments.length > 3) {
    throw new Error("This message contains too many attachments.");
  }
  const attachmentIds = new Set<string>();
  const attachments = value.attachments.map((attachment) => {
    if (
      typeof attachment !== "object" ||
      attachment === null ||
      !("id" in attachment) ||
      typeof attachment.id !== "string" ||
      !("name" in attachment) ||
      typeof attachment.name !== "string" ||
      attachment.name.length > 200 ||
      !("type" in attachment) ||
      typeof attachment.type !== "string"
    ) {
      throw new Error("This message contains an invalid attachment.");
    }
    if (
      !/^[A-Za-z0-9_-]{8,64}$/.test(attachment.id) ||
      !["image/jpeg", "image/png", "image/webp", "image/gif"].includes(attachment.type) ||
      attachmentIds.has(attachment.id)
    ) {
      throw new Error("This message contains an invalid attachment.");
    }
    attachmentIds.add(attachment.id);
    return {
      id: attachment.id,
      name: attachment.name,
      type: attachment.type,
    };
  });
  let sender = "";
  if ("sender" in value) {
    try {
      sender = normalizeSenderName(value.sender);
    } catch {
      throw new Error("This message content is invalid.");
    }
  }
  const theme = resolveCardTheme("theme" in value ? value.theme : undefined);
  return {
    version: 1,
    html: value.html,
    attachments,
    ...(sender ? { sender } : {}),
    ...(theme !== DEFAULT_CARD_THEME ? { theme } : {}),
  };
}
