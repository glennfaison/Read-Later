"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  SAVED_MESSAGES_KEY,
  parseSavedMessages,
  removeSavedMessage,
  saveMessage,
  type SavedMessage,
  type SavedMessageInput,
  type StorageLike,
} from "./saved-messages";

const EMPTY: SavedMessage[] = [];
const listeners = new Set<() => void>();
let cache: { raw: string | null; entries: SavedMessage[] } | null = null;

function getStorage(): StorageLike | null {
  try {
    return window.localStorage;
  } catch {
    return null; // Blocked (e.g. strict privacy settings).
  }
}

function emit() {
  listeners.forEach((listener) => listener());
}

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === SAVED_MESSAGES_KEY) onChange();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot(): SavedMessage[] {
  const storage = getStorage();
  let raw: string | null = null;
  try {
    raw = storage?.getItem(SAVED_MESSAGES_KEY) ?? null;
  } catch {
    raw = null;
  }
  // useSyncExternalStore needs a referentially stable snapshot between changes.
  if (!cache || cache.raw !== raw) cache = { raw, entries: parseSavedMessages(raw) };
  return cache.entries;
}

function getServerSnapshot(): SavedMessage[] {
  return EMPTY;
}

export function useSavedMessages() {
  const entries = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const save = useCallback((input: SavedMessageInput): boolean => {
    const storage = getStorage();
    if (!storage) return false;
    const result = saveMessage(storage, input);
    emit();
    return result.ok;
  }, []);

  const remove = useCallback((id: string): boolean => {
    const storage = getStorage();
    if (!storage) return false;
    const result = removeSavedMessage(storage, id);
    emit();
    return result.ok;
  }, []);

  return { entries, save, remove };
}
