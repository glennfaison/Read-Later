import { describe, expect, it } from "vitest";
import {
  MAX_ATTACHMENTS,
  MAX_ENCRYPTED_ATTACHMENT_BYTES,
  MESSAGE_RETENTION_MS,
  isExpired,
  isUnlocked,
  resolveUnlockTime,
  validateAttachmentDescriptors,
  validateStoredAttachments,
  MAX_SENDER_NAME_LENGTH,
  normalizeSenderName,
} from "./message-rules";

const now = new Date("2026-12-18T12:00:00.000Z");
const id = "abcdefghijklmnopqrstuvwx";

describe("resolveUnlockTime", () => {
  it("accepts a future absolute timestamp", () => {
    expect(resolveUnlockTime("2026-12-25T12:00:00.000Z", false, now)).toEqual(
      new Date("2026-12-25T12:00:00.000Z"),
    );
  });

  it("rejects empty, invalid, and past times unless Send now was explicit", () => {
    expect(() => resolveUnlockTime("", false, now)).toThrow(/future unlock time/);
    expect(() => resolveUnlockTime("not-a-date", false, now)).toThrow(/future/);
    expect(() => resolveUnlockTime("2026-12-18T11:59:59.999Z", false, now)).toThrow(
      /future/,
    );
  });

  it("uses the supplied current instant for Send now", () => {
    expect(resolveUnlockTime(null, true, now)).toBe(now);
  });
});

describe("attachment limits", () => {
  it("allows up to three encrypted attachments within the ciphertext size bound", () => {
    const descriptors = Array.from({ length: MAX_ATTACHMENTS }, (_, index) => ({
      id: `attachment${index}`,
      encryptedSize: MAX_ENCRYPTED_ATTACHMENT_BYTES,
    }));
    expect(validateAttachmentDescriptors(descriptors)).toHaveLength(MAX_ATTACHMENTS);
  });

  it("rejects excess, duplicate, or oversized attachment descriptors", () => {
    const descriptor = { id: "attachment01", encryptedSize: 1024 };
    expect(() =>
      validateAttachmentDescriptors([
        descriptor,
        { ...descriptor, id: "attachment02" },
        { ...descriptor, id: "attachment03" },
        { ...descriptor, id: "attachment04" },
      ]),
    ).toThrow(/no more than 3/);
    expect(() => validateAttachmentDescriptors([descriptor, descriptor])).toThrow(
      /unique/,
    );
    expect(() =>
      validateAttachmentDescriptors([
        { id: "attachment01", encryptedSize: MAX_ENCRYPTED_ATTACHMENT_BYTES + 1 },
      ]),
    ).toThrow(/10 MB/);
  });

  it("accepts only attachment keys scoped to their message", () => {
    const attachments = [
      {
        id: "attachment01",
        objectKey: `timed-messages/${id}/attachments/abcdefghijklmnopqrstuvwx`,
        encryptedSize: 1024,
      },
    ];
    expect(validateStoredAttachments(attachments, id)).toEqual(attachments);
    expect(() =>
      validateStoredAttachments(
        [{ ...attachments[0], objectKey: "timed-messages/other/attachments/file" }],
        id,
      ),
    ).toThrow(/10 MB/);
  });
});

describe("timed message lifecycle", () => {
  it("sets expiration thirty days after the unlock instant", () => {
    expect(MESSAGE_RETENTION_MS).toBe(30 * 24 * 60 * 60 * 1000);
  });

  it("treats the exact expiration and unlock instants as expired and unlocked", () => {
    expect(isExpired(now, now)).toBe(true);
    expect(isUnlocked(now, now)).toBe(true);
  });
});

describe("sender attribution", () => {
  it("treats a missing or blank sign-off as anonymous", () => {
    expect(normalizeSenderName(undefined)).toBe("");
    expect(normalizeSenderName(null)).toBe("");
    expect(normalizeSenderName("")).toBe("");
    expect(normalizeSenderName("   \n\t ")).toBe("");
  });

  it("trims and collapses whitespace but keeps emoji and accents", () => {
    expect(normalizeSenderName("  Zoë   &  Sam \u{1F384} ")).toBe("Zoë & Sam \u{1F384}");
  });

  it("strips control and bidirectional override characters", () => {
    expect(normalizeSenderName("Al\u0000ex\u202E")).toBe("Al ex");
    expect(normalizeSenderName("\u2066Mum\u2069")).toBe("Mum");
  });

  it("enforces the length limit in visible characters", () => {
    expect(normalizeSenderName("a".repeat(MAX_SENDER_NAME_LENGTH))).toHaveLength(
      MAX_SENDER_NAME_LENGTH,
    );
    expect(() => normalizeSenderName("a".repeat(MAX_SENDER_NAME_LENGTH + 1))).toThrow(
      /characters or fewer/,
    );
    // Emoji outside the BMP are 2 UTF-16 units but one visible character.
    expect(normalizeSenderName("\u{1F384}".repeat(MAX_SENDER_NAME_LENGTH))).not.toBe("");
  });

  it("rejects values that are not text", () => {
    expect(() => normalizeSenderName(42)).toThrow();
    expect(() => normalizeSenderName({ name: "x" })).toThrow();
  });
});
