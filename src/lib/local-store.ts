"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * Tiny localStorage store that is safe for static export / SSR:
 * the server (and the first client render) always sees the fallback value,
 * then React swaps in the saved value without a hydration mismatch.
 */
const listeners = new Set<() => void>();

export function subscribeStored(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);

  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function readStored(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStored(key: string, value: string | null) {
  try {
    if (value === null) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, value);
    }
  } catch {
    // Private mode or storage full: keep working in memory only.
  }

  listeners.forEach((listener) => listener());
}

export function useStoredString(key: string, fallback: string): [string, (value: string) => void] {
  const value = useSyncExternalStore(
    subscribeStored,
    () => readStored(key) ?? fallback,
    () => fallback,
  );
  const setValue = useCallback((next: string) => writeStored(key, next), [key]);

  return [value, setValue];
}

export function useStoredBoolean(key: string, fallback: boolean): [boolean, (value: boolean) => void] {
  const [raw, setRaw] = useStoredString(key, String(fallback));
  const setValue = useCallback((next: boolean) => setRaw(String(next)), [setRaw]);

  return [raw === "true", setValue];
}
