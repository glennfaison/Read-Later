"use client";

import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void): () => void {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

function getSnapshot(): string {
  return window.location.hash;
}

function getServerSnapshot(): null {
  return null;
}

export function useUrlFragment(): string | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
