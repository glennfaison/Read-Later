import { afterEach, describe, expect, it, vi } from "vitest";
import { MESSAGE_RETENTION_MS } from "./message-rules";
import {
  MAX_SAVED_MESSAGES,
  SAVED_MESSAGES_KEY,
  buildManagementUrl,
  buildShareUrl,
  parseSavedMessages,
  readSavedMessages,
  removeSavedMessage,
  saveMessage,
  savedMessageStatus,
  type StorageLike,
} from "./saved-messages";

const KEY = "k".repeat(43);
const TOKEN = "t".repeat(43);

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  const storage: StorageLike & { data: Map<string, string> } = {
    data,
    getItem: (name) => data.get(name) ?? null,
    setItem: (name, value) => void data.set(name, value),
  };
  return storage;
}

function entry(n: number, unlockAt = "2030-12-25T12:00:00.000Z") {
  return {
    id: `message-${String(n).padStart(4, "0")}`,
    key: KEY,
    token: TOKEN,
    unlockAt,
  };
}

afterEach(() => vi.unstubAllGlobals());

describe("saved messages: persistence", () => {
  it("survives a reload (a fresh read of the same storage)", () => {
    const storage = memoryStorage();
    expect(saveMessage(storage, entry(1), new Date("2030-01-01T00:00:00Z")).ok).toBe(true);

    const reloaded = readSavedMessages(storage);
    expect(reloaded).toEqual([
      {
        ...entry(1),
        savedAt: "2030-01-01T00:00:00.000Z",
      },
    ]);
  });

  it("stores only links' secrets and display metadata, never message content", () => {
    const storage = memoryStorage();
    const withExtras = {
      ...entry(1),
      html: "<p>my private note</p>",
      attachments: [{ name: "photo.png" }],
    };
    saveMessage(storage, withExtras);

    const raw = storage.data.get(SAVED_MESSAGES_KEY) as string;
    expect(raw).not.toContain("private note");
    expect(raw).not.toContain("photo.png");
    expect(Object.keys(JSON.parse(raw)[0]).sort()).toEqual([
      "id",
      "key",
      "savedAt",
      "token",
      "unlockAt",
    ]);
  });

  it("keeps newest first and refreshes rather than duplicates an existing entry", () => {
    const storage = memoryStorage();
    saveMessage(storage, entry(1));
    saveMessage(storage, entry(2));
    saveMessage(storage, entry(1));
    expect(readSavedMessages(storage).map((item) => item.id)).toEqual([
      "message-0001",
      "message-0002",
    ]);
  });

  it("caps the list so it cannot grow without bound", () => {
    const storage = memoryStorage();
    for (let n = 0; n < MAX_SAVED_MESSAGES + 5; n += 1) saveMessage(storage, entry(n));
    const saved = readSavedMessages(storage);
    expect(saved).toHaveLength(MAX_SAVED_MESSAGES);
    expect(saved[0].id).toBe(entry(MAX_SAVED_MESSAGES + 4).id);
  });

  it("rejects malformed input instead of saving it", () => {
    const storage = memoryStorage();
    expect(saveMessage(storage, { ...entry(1), token: "short" }).ok).toBe(false);
    expect(saveMessage(storage, { ...entry(1), id: "bad id/../x" }).ok).toBe(false);
    expect(saveMessage(storage, { ...entry(1), unlockAt: "not a date" }).ok).toBe(false);
    expect(storage.data.has(SAVED_MESSAGES_KEY)).toBe(false);
  });
});

describe("saved messages: resilience", () => {
  it("ignores corrupt, wrongly shaped, tampered, and duplicate data", () => {
    expect(parseSavedMessages(null)).toEqual([]);
    expect(parseSavedMessages("{not json")).toEqual([]);
    expect(parseSavedMessages('{"id":"x"}')).toEqual([]);

    const good = { ...entry(1), savedAt: "2030-01-01T00:00:00.000Z" };
    const raw = JSON.stringify([
      good,
      good, // duplicate id
      { ...good, id: "javascript:alert(1)//" },
      { ...good, id: "message-0002", key: "short" },
      { ...good, id: "message-0003", unlockAt: "nope" },
      null,
      "string",
    ]);
    expect(parseSavedMessages(raw)).toEqual([good]);
  });

  it("does not throw when storage is blocked or full", () => {
    const blocked: StorageLike = {
      getItem: () => {
        throw new Error("SecurityError");
      },
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
    };
    expect(readSavedMessages(blocked)).toEqual([]);
    expect(saveMessage(blocked, entry(1)).ok).toBe(false);
    expect(removeSavedMessage(blocked, entry(1).id).ok).toBe(false);
  });

  it("keeps existing entries when a write fails", () => {
    const storage = memoryStorage();
    saveMessage(storage, entry(1));
    storage.setItem = () => {
      throw new Error("QuotaExceededError");
    };
    const result = saveMessage(storage, entry(2));
    expect(result.ok).toBe(false);
    expect(result.entries.map((item) => item.id)).toEqual([entry(1).id]);
  });
});

describe("saved messages: local removal is separate from remote deletion", () => {
  it("removes only the chosen entry from this browser", () => {
    const storage = memoryStorage();
    saveMessage(storage, entry(1));
    saveMessage(storage, entry(2));

    const result = removeSavedMessage(storage, entry(1).id);
    expect(result.ok).toBe(true);
    expect(readSavedMessages(storage).map((item) => item.id)).toEqual([entry(2).id]);
    expect(removeSavedMessage(storage, "message-9999").ok).toBe(true);
    expect(readSavedMessages(storage)).toHaveLength(1);
  });

  it("never makes a network request, so the Timed Message is not deleted", () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const storage = memoryStorage();
    saveMessage(storage, entry(1));
    removeSavedMessage(storage, entry(1).id);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe("saved message links and status", () => {
  it("rebuilds links from the stored secrets for the current origin", () => {
    const item = { id: "abcdefgh12345678", key: KEY, token: TOKEN };
    expect(buildShareUrl("https://example.com", item)).toBe(
      `https://example.com/m/abcdefgh12345678#key=${KEY}`,
    );
    expect(buildManagementUrl("https://example.com", item)).toBe(
      `https://example.com/manage/abcdefgh12345678#token=${TOKEN}&key=${KEY}`,
    );
  });

  it("derives waiting, open, and expired from the Unlock Time", () => {
    const unlockAt = "2030-12-25T12:00:00.000Z";
    const at = (ms: number) => new Date(new Date(unlockAt).getTime() + ms);
    expect(savedMessageStatus({ unlockAt }, at(-1))).toBe("waiting");
    expect(savedMessageStatus({ unlockAt }, at(0))).toBe("open");
    expect(savedMessageStatus({ unlockAt }, at(MESSAGE_RETENTION_MS - 1))).toBe("open");
    expect(savedMessageStatus({ unlockAt }, at(MESSAGE_RETENTION_MS))).toBe("expired");
  });
});
