import { describe, expect, it } from "vitest";
import {
  createEncryptionKey,
  decryptText,
  encryptText,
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
