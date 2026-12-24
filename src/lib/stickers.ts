import type { LearningItem } from "@/types/learning";
import { animalsTopic } from "@/data/topics/animals";
import { fruitsTopic } from "@/data/topics/fruits";
import { objectsTopic } from "@/data/topics/objects";
import { vehiclesTopic } from "@/data/topics/vehicles";

/**
 * Stickers reuse the Noto Emoji pictures already in the app (Apache 2.0),
 * so every sticker also has a voice recording of its name.
 */
export type Sticker = {
  id: string;
  item: LearningItem;
  /** Every 8th sticker is a shiny gold one. */
  gold: boolean;
};

/** Stars needed for each new sticker (the first one is free). */
export const STARS_PER_STICKER = 5;

const SOURCES = [animalsTopic.items, fruitsTopic.items, vehiclesTopic.items, objectsTopic.items];
const MAX_STICKERS = 48;

/** Take one from each topic in turn, so the album fills with a mix from the start. */
function buildCatalog(): Sticker[] {
  const lists = SOURCES.map((items) => items.filter((item) => item.image.includes("/noto/")));
  const picked: LearningItem[] = [];

  for (let round = 0; picked.length < MAX_STICKERS && lists.some((list) => round < list.length); round += 1) {
    lists.forEach((list) => {
      if (list[round] && picked.length < MAX_STICKERS) {
        picked.push(list[round]);
      }
    });
  }

  return picked.map((item, index) => ({ id: `sticker-${item.id}`, item, gold: index % 8 === 7 }));
}

export const STICKERS: Sticker[] = buildCatalog();

export function unlockedCount(totalStars: number): number {
  return Math.min(STICKERS.length, 1 + Math.floor(totalStars / STARS_PER_STICKER));
}

/** Stars still needed for the next sticker, or null when all are unlocked. */
export function starsToNext(totalStars: number): number | null {
  if (unlockedCount(totalStars) >= STICKERS.length) {
    return null;
  }

  return STARS_PER_STICKER - (totalStars % STARS_PER_STICKER);
}

export const stickerById = (id: string) => STICKERS.find((sticker) => sticker.id === id);
