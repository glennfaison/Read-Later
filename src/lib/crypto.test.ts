import { describe, expect, it } from "vitest";
import {
  createEncryptionKey,
  createMessagePayload,
  decryptText,
  encryptText,
  validateMessagePayload,
} from "./crypto";

describe("browser encryption helpers", () => {
  it("encrypts and decrypts rich message data using the link key", async () => {
    const key = createEncryptionKey();
    const plaintext = JSON.stringify({
      version: 1,
      html: "<p>Happy <strong>holidays</strong> 🎄</p>",
      attachments: [],
    });
    const encrypted = await encryptText(key, plaintext);

    expect(encrypted.ciphertext).not.toContain(plaintext);
    await expect(decryptText(key, encrypted)).resolves.toBe(plaintext);
  });

  it("rejects a message encrypted with a different link key", async () => {
    const encrypted = await encryptText(createEncryptionKey(), "secret");
    await expect(decryptText(createEncryptionKey(), encrypted)).rejects.toThrow();
  });
});

describe("message payload sender attribution", () => {
  const base = { html: "<p>Happy holidays</p>", attachments: [] };

  it("omits the sender entirely when blank", () => {
    const payload = createMessagePayload({ ...base, sender: "   " });
    expect(payload).toEqual({ version: 1, ...base });
    expect(payload).not.toHaveProperty("sender");
    expect(createMessagePayload(base)).not.toHaveProperty("sender");
  });

  it("includes a trimmed sender when provided", () => {
    expect(createMessagePayload({ ...base, sender: "  Alex " }).sender).toBe("Alex");
  });

  it("rejects an over-long sender before encrypting", () => {
    expect(() => createMessagePayload({ ...base, sender: "x".repeat(61) })).toThrow();
  });

  it("still validates messages created before attribution existed", () => {
    const legacy = validateMessagePayload({ version: 1, ...base });
    expect(legacy).toEqual({ version: 1, ...base });
    expect(legacy).not.toHaveProperty("sender");
  });

  it("rejects malformed sender values in a decrypted payload", () => {
    expect(() => validateMessagePayload({ version: 1, ...base, sender: 7 })).toThrow(
      "This message content is invalid.",
    );
    expect(() =>
      validateMessagePayload({ version: 1, ...base, sender: "x".repeat(61) }),
    ).toThrow("This message content is invalid.");
  });

  it("round-trips through encryption and survives an edit", async () => {
    const key = createEncryptionKey();
    const first = await encryptText(
      key,
      JSON.stringify(createMessagePayload({ ...base, sender: "Alex" })),
    );
    const opened = validateMessagePayload(JSON.parse(await decryptText(key, first)));
    expect(opened.sender).toBe("Alex");

    // The Sender changes it, then removes it, via the Management Link flow.
    const changed = await encryptText(
      key,
      JSON.stringify(createMessagePayload({ ...base, sender: "Alex & Sam" })),
    );
    expect(
      validateMessagePayload(JSON.parse(await decryptText(key, changed))).sender,
    ).toBe("Alex & Sam");

    const removed = await encryptText(
      key,
      JSON.stringify(createMessagePayload({ ...base, sender: "" })),
    );
    expect(
      validateMessagePayload(JSON.parse(await decryptText(key, removed))),
    ).not.toHaveProperty("sender");
  });

  it("keeps the sender out of everything the server stores", async () => {
    const key = createEncryptionKey();
    const name = "Secret Admirer";
    const stored = await encryptText(
      key,
      JSON.stringify(createMessagePayload({ ...base, sender: name })),
    );
    // The server only ever receives { ciphertext, iv }; neither exposes the name.
    expect(Object.keys(stored).sort()).toEqual(["ciphertext", "iv"]);
    expect(JSON.stringify(stored)).not.toContain(name);
    expect(atob(stored.ciphertext.replaceAll("-", "+").replaceAll("_", "/"))).not.toContain(name);
  });
});
