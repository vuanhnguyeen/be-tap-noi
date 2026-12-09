"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { readStored, subscribeStored, useStoredString, writeStored } from "@/lib/local-store";
import { TOPICS } from "@/data/topics";

/** A star is earned the first time the child meets each word. */
const keyFor = (slug: string) => `stars:${slug}`;

function parse(raw: string): string[] {
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export function useTopicStars(slug: string) {
  const [raw] = useStoredString(keyFor(slug), "[]");
  const earned = useMemo(() => new Set(parse(raw)), [raw]);

  /** Returns true when this call earned a brand-new star. */
  const earn = useCallback(
    (itemId: string): boolean => {
      const current = parse(readStored(keyFor(slug)) ?? "[]");

      if (current.includes(itemId)) {
        return false;
      }

      writeStored(keyFor(slug), JSON.stringify([...current, itemId]));
      return true;
    },
    [slug],
  );

  const reset = useCallback(() => writeStored(keyFor(slug), null), [slug]);

  return { earned, count: earned.size, earn, reset };
}

const ALL_KEYS = TOPICS.map((topic) => keyFor(topic.slug));
const SEPARATOR = "\u0000";

export function useTotalStars(): number {
  // The snapshot is one joined string, so React can compare it cheaply.
  const joined = useSyncExternalStore(
    subscribeStored,
    () => ALL_KEYS.map((key) => readStored(key) ?? "[]").join(SEPARATOR),
    () => "",
  );

  return useMemo(
    () => (joined ? joined.split(SEPARATOR).reduce((sum, raw) => sum + parse(raw).length, 0) : 0),
    [joined],
  );
}
