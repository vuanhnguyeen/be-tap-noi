"use client";

import { useCallback, useMemo } from "react";
import { useStoredString } from "@/lib/local-store";
import { unlockedCount } from "@/lib/stickers";
import { useTotalStars } from "@/hooks/use-stars";

export type SceneId = "farm" | "ocean";

export type PlacedSticker = {
  /** Unique per placement. */
  key: string;
  sticker: string;
  scene: SceneId;
  /** Centre position in % of the scene. */
  x: number;
  y: number;
  rotate: number;
};

const PLACED_KEY = "album:placed";
const SEEN_KEY = "album:seen";

function parsePlaced(raw: string): PlacedSticker[] {
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? (value as PlacedSticker[]).filter((entry) => entry && typeof entry.sticker === "string") : [];
  } catch {
    return [];
  }
}

/** Unlocked sticker count, and whether there are new ones the child has not seen yet. */
export function useStickerProgress() {
  const totalStars = useTotalStars();
  const [seenRaw, setSeenRaw] = useStoredString(SEEN_KEY, "0");
  const unlocked = unlockedCount(totalStars);
  const seen = Number.parseInt(seenRaw, 10) || 0;

  const markSeen = useCallback(() => setSeenRaw(String(unlocked)), [setSeenRaw, unlocked]);

  return { totalStars, unlocked, seen, hasNew: unlocked > seen, markSeen };
}

/** Stickers stuck on the album pages, saved on this device. */
export function usePlacedStickers() {
  const [raw, setRaw] = useStoredString(PLACED_KEY, "[]");
  const placed = useMemo(() => parsePlaced(raw), [raw]);

  const save = useCallback((next: PlacedSticker[]) => setRaw(JSON.stringify(next)), [setRaw]);

  return { placed, save };
}
