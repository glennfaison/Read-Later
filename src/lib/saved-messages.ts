import { MESSAGE_RETENTION_MS } from "./message-rules";

/**
 * Same-browser list of Timed Messages the Sender chose to remember.
 *
 * An entry holds the Share Link key and Management Link token, which are
 * capabilities: anyone with access to this browser profile can use them. It
 * never holds decrypted message text or attachment contents. Nothing here
 * talks to the server; removing an entry only forgets the links locally and
 * never deletes the Timed Message.
 */
export const SAVED_MESSAGES_KEY = "letter-for-later:saved-messages:v1";
export const MAX_SAVED_MESSAGES = 50;

export type SavedMessage = {
  id: string;
  /** Share Link decryption key (the `#key=` fragment value). */
  key: string;
  /** Management Link capability token (the `#token=` fragment value). */
  token: string;
  /** ISO 8601 Unlock Time. */
  unlockAt: string;
  /** ISO 8601 time the entry was saved on this device. */
  savedAt: string;
};

export type SavedMessageInput = Pick<SavedMessage, "id" | "key" | "token"> & {
  unlockAt: Date | string;
};

export type StorageLike = Pick<Storage, "getItem" | "setItem">;

export type SaveResult =
  | { ok: true; entries: SavedMessage[] }
  | { ok: false; entries: SavedMessage[] };

const ID_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;
const SECRET_PATTERN = /^[A-Za-z0-9_-]{43}$/;

function toIso(value: unknown): string | null {
  if (typeof value !== "string" && !(value instanceof Date)) return null;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toISOString() : null;
}

function parseEntry(value: unknown): SavedMessage | null {
  if (typeof value !== "object" || value === null) return null;
  const { id, key, token, unlockAt, savedAt } = value as Record<string, unknown>;
  if (
    typeof id !== "string" ||
    !ID_PATTERN.test(id) ||
    typeof key !== "string" ||
    !SECRET_PATTERN.test(key) ||
    typeof token !== "string" ||
    !SECRET_PATTERN.test(token)
  ) {
    return null;
  }
  const unlockIso = toIso(unlockAt);
  const savedIso = toIso(savedAt);
  if (!unlockIso || !savedIso) return null;
  return { id, key, token, unlockAt: unlockIso, savedAt: savedIso };
}

/**
 * Tolerant parser: corrupt JSON, a wrong shape, tampered or duplicate entries
 * are dropped instead of throwing, so a bad value can never break the page.
 */
export function parseSavedMessages(raw: string | null | undefined): SavedMessage[] {
  if (!raw) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];
  const seen = new Set<string>();
  const entries: SavedMessage[] = [];
  for (const item of parsed) {
    const entry = parseEntry(item);
    if (!entry || seen.has(entry.id)) continue;
    seen.add(entry.id);
    entries.push(entry);
    if (entries.length >= MAX_SAVED_MESSAGES) break;
  }
  return entries;
}

export function readSavedMessages(storage: StorageLike): SavedMessage[] {
  try {
    return parseSavedMessages(storage.getItem(SAVED_MESSAGES_KEY));
  } catch {
    return [];
  }
}

function write(storage: StorageLike, entries: SavedMessage[]): boolean {
  try {
    storage.setItem(SAVED_MESSAGES_KEY, JSON.stringify(entries));
    return true;
  } catch {
    return false;
  }
}

/** Saves (or refreshes) an entry, newest first. Never throws. */
export function saveMessage(
  storage: StorageLike,
  input: SavedMessageInput,
  now = new Date(),
): SaveResult {
  const existing = readSavedMessages(storage);
  const entry = parseEntry({
    id: input.id,
    key: input.key,
    token: input.token,
    unlockAt: input.unlockAt,
    savedAt: now.toISOString(),
  });
  if (!entry) return { ok: false, entries: existing };
  const entries = [entry, ...existing.filter((item) => item.id !== entry.id)].slice(
    0,
    MAX_SAVED_MESSAGES,
  );
  return write(storage, entries) ? { ok: true, entries } : { ok: false, entries: existing };
}

/**
 * Forgets an entry on this device only. This deliberately has no network
 * access: deleting the Timed Message itself is a separate Management Link
 * action.
 */
export function removeSavedMessage(storage: StorageLike, id: string): SaveResult {
  const existing = readSavedMessages(storage);
  const entries = existing.filter((item) => item.id !== id);
  return write(storage, entries) ? { ok: true, entries } : { ok: false, entries: existing };
}

type LinkParts = Pick<SavedMessage, "id" | "key" | "token">;

export function buildShareUrl(origin: string, { id, key }: Pick<LinkParts, "id" | "key">): string {
  return `${origin}/m/${id}#key=${encodeURIComponent(key)}`;
}

export function buildManagementUrl(origin: string, { id, key, token }: LinkParts): string {
  return `${origin}/manage/${id}#token=${encodeURIComponent(token)}&key=${encodeURIComponent(key)}`;
}

export type SavedMessageStatus = "waiting" | "open" | "expired";

/** Display status derived locally from the stored Unlock Time. */
export function savedMessageStatus(
  entry: Pick<SavedMessage, "unlockAt">,
  now = new Date(),
): SavedMessageStatus {
  const unlockAt = new Date(entry.unlockAt).getTime();
  if (now.getTime() < unlockAt) return "waiting";
  if (now.getTime() >= unlockAt + MESSAGE_RETENTION_MS) return "expired";
  return "open";
}
