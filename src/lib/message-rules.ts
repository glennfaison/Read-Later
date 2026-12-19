import type { StoredAttachment } from "./schema";

export const MAX_ATTACHMENTS = 3;
export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
export const MAX_ENCRYPTED_ATTACHMENT_BYTES = MAX_ATTACHMENT_BYTES + 28;
export const MESSAGE_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;

export type AttachmentDescriptor = {
  id: string;
  encryptedSize: number;
};

export function resolveUnlockTime(
  value: unknown,
  sendNow: unknown,
  now = new Date(),
): Date {
  if (sendNow === true) return now;
  if (typeof value !== "string" || value.length === 0) {
    throw new Error("Choose a future unlock time or explicitly select Send now.");
  }

  const unlockAt = new Date(value);
  if (!Number.isFinite(unlockAt.getTime()) || unlockAt.getTime() <= now.getTime()) {
    throw new Error("Unlock time must be in the future.");
  }
  return unlockAt;
}

export function validateAttachmentDescriptors(
  value: unknown,
): AttachmentDescriptor[] {
  if (!Array.isArray(value) || value.length > MAX_ATTACHMENTS) {
    throw new Error(`Add no more than ${MAX_ATTACHMENTS} images or GIFs.`);
  }

  const ids = new Set<string>();
  return value.map((attachment) => {
    if (
      typeof attachment !== "object" ||
      attachment === null ||
      !("id" in attachment) ||
      typeof attachment.id !== "string" ||
      !/^[A-Za-z0-9_-]{8,64}$/.test(attachment.id) ||
      !("encryptedSize" in attachment) ||
      typeof attachment.encryptedSize !== "number" ||
      !Number.isInteger(attachment.encryptedSize) ||
      attachment.encryptedSize <= 28 ||
      attachment.encryptedSize > MAX_ENCRYPTED_ATTACHMENT_BYTES
    ) {
      throw new Error("An attachment is invalid or exceeds the 10 MB limit.");
    }
    if (ids.has(attachment.id)) {
      throw new Error("Attachment IDs must be unique.");
    }
    ids.add(attachment.id);
    return { id: attachment.id, encryptedSize: attachment.encryptedSize };
  });
}

export function validateStoredAttachments(
  value: unknown,
  messageId: string,
): StoredAttachment[] {
  if (!Array.isArray(value) || value.length > MAX_ATTACHMENTS) {
    throw new Error(`Add no more than ${MAX_ATTACHMENTS} images or GIFs.`);
  }

  const ids = new Set<string>();
  return value.map((attachment) => {
    if (
      typeof attachment !== "object" ||
      attachment === null ||
      !("id" in attachment) ||
      typeof attachment.id !== "string" ||
      !/^[A-Za-z0-9_-]{8,64}$/.test(attachment.id) ||
      !("objectKey" in attachment) ||
      typeof attachment.objectKey !== "string" ||
      !new RegExp(
        `^timed-messages/${messageId}/attachments/[A-Za-z0-9_-]{24}$`,
      ).test(attachment.objectKey) ||
      !("encryptedSize" in attachment) ||
      typeof attachment.encryptedSize !== "number" ||
      !Number.isInteger(attachment.encryptedSize) ||
      attachment.encryptedSize <= 28 ||
      attachment.encryptedSize > MAX_ENCRYPTED_ATTACHMENT_BYTES
    ) {
      throw new Error("An attachment is invalid or exceeds the 10 MB limit.");
    }
    if (ids.has(attachment.id)) throw new Error("Attachment IDs must be unique.");
    ids.add(attachment.id);
    return {
      id: attachment.id,
      objectKey: attachment.objectKey,
      encryptedSize: attachment.encryptedSize,
    };
  });
}

export function isExpired(expiresAt: Date, now = new Date()): boolean {
  return expiresAt.getTime() <= now.getTime();
}

export function isUnlocked(unlockAt: Date, now = new Date()): boolean {
  return unlockAt.getTime() <= now.getTime();
}
