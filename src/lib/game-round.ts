/** Shared helpers for the "hear a word, tap the right picture" games. */

/** Correct answers in a row that earn a celebration. */
export const GAME_GOAL = 5;

/**
 * When the 5th wagon is loaded, a big train crosses the screen before the celebration.
 * `start` is the pause before it sets off, `run` how long the crossing takes (ms).
 */
export const TRAIN_PARADE = { start: 500, run: 3600 };

export function shuffle<T>(list: T[]): T[] {
  const copy = [...list];

  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }

  return copy;
}

/**
 * Picks a target (never the same as last round) plus up to `choices - 1` other items,
 * returned in random order. Values are indexes into the topic's items.
 */
export function pickChoices(length: number, previousTarget: number | null, choices = 3) {
  const all = Array.from({ length }, (_, index) => index);
  const candidates = all.filter((index) => index !== previousTarget);
  const pool = candidates.length ? candidates : all;
  const target = pool[Math.floor(Math.random() * pool.length)] ?? 0;
  const others = shuffle(all.filter((index) => index !== target)).slice(0, Math.max(0, Math.min(choices - 1, length - 1)));

  return { target, options: shuffle([target, ...others]) };
}
