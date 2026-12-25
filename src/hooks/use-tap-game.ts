"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LearningItem } from "@/types/learning";
import { GAME_GOAL, TRAIN_PARADE } from "@/lib/game-round";
import { hasUserActivation, sfx } from "@/lib/sfx";

export type GameRound = {
  id: number;
  /** Index into the topic's items of the word to find. */
  target: number;
};

/** Props every "hear a word, tap the picture" game receives from the lesson screen. */
export type TapGameProps = {
  items: LearningItem[];
  soundEnabled: boolean;
  isPlaying: boolean;
  play: (item: LearningItem) => Promise<void>;
  stop: () => void;
  onCorrect: (item: LearningItem) => void;
  onGoal: () => void;
  /** True while a celebration covers the game: nothing new starts behind it. */
  paused?: boolean;
};

type TapGameOptions<R extends GameRound> = Omit<TapGameProps, "isPlaying"> & {
  /** Builds the next round; `previousTarget` should not be asked twice in a row. */
  makeRound: (length: number, previousTarget: number | null, id: number) => R;
  /** Sound for a right answer (the word is read again afterwards). */
  successSound: () => void;
  /** When to read the word again after a right answer, in ms. */
  sayAgainAfter: number;
  /** How long the right answer is shown before the next round, in ms. */
  showAnswerFor: number;
};

/**
 * Shared rules for the tap games: a new word every round, gentle retries on a wrong tap,
 * a star for each right answer and a celebration after GAME_GOAL in a row.
 */
export function useTapGame<R extends GameRound>({
  items,
  soundEnabled,
  play,
  stop,
  onCorrect,
  onGoal,
  paused = false,
  makeRound,
  successSound,
  sayAgainAfter,
  showAnswerFor,
}: TapGameOptions<R>) {
  const [round, setRound] = useState<R | null>(null);
  const [wrong, setWrong] = useState<number[]>([]);
  const [wobble, setWobble] = useState<{ index: number; key: number } | null>(null);
  const [solved, setSolved] = useState(false);
  const [score, setScore] = useState(0);
  const [waitingForReplay, setWaitingForReplay] = useState(false);
  /** Items answered right in this streak: they ride in the train's wagons. */
  const [cargo, setCargo] = useState<number[]>([]);
  /** How many full trains have left; a new empty train rolls in after each. */
  const [trips, setTrips] = useState(0);
  const timerRef = useRef<number | null>(null);
  const makeRoundRef = useRef(makeRound);

  const target = round ? items[round.target] : undefined;

  const say = useCallback(
    (item: LearningItem | undefined, delay = 0) => {
      if (!item || !soundEnabled) {
        return;
      }

      window.setTimeout(() => void play(item), delay);
    },
    [play, soundEnabled],
  );

  const nextRound = useCallback(() => {
    setRound((previous) => makeRoundRef.current(items.length, previous?.target ?? null, (previous?.id ?? 0) + 1));
    setWrong([]);
    setWobble(null);
    setSolved(false);
  }, [items.length]);

  // First round is created on the client only, after mount.
  useEffect(() => {
    const id = window.setTimeout(nextRound, 0);
    return () => window.clearTimeout(id);
  }, [nextRound]);

  // Say the word for every new round.
  useEffect(() => {
    if (round && hasUserActivation()) {
      say(items[round.target], 400);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the round changes
  }, [round?.id]);

  // The celebration was closed with "Chơi tiếp": start a fresh round now.
  useEffect(() => {
    if (!waitingForReplay || paused) {
      return;
    }

    const id = window.setTimeout(() => {
      setWaitingForReplay(false);
      nextRound();
    }, 0);

    return () => window.clearTimeout(id);
  }, [nextRound, paused, waitingForReplay]);

  useEffect(() => () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
    }
  }, []);

  const choose = (itemIndex: number) => {
    if (!round || solved || !target) {
      return;
    }

    if (itemIndex === round.target) {
      setSolved(true);
      stop();

      if (soundEnabled) {
        successSound();
      }

      say(target, sayAgainAfter);
      onCorrect(target);
      const nextScore = score + 1;
      setScore(nextScore);
      setCargo((list) => [...list, round.target]);

      const trainFull = nextScore >= GAME_GOAL;

      if (trainFull && soundEnabled) {
        // Train full: "tu tu!" as it sets off across the screen.
        window.setTimeout(() => sfx.toot(), TRAIN_PARADE.start + 150);
      }

      timerRef.current = window.setTimeout(() => {
        if (nextScore >= GAME_GOAL) {
          // Hold here until the celebration is closed, so nothing plays behind it.
          setScore(0);
          setCargo([]);
          setTrips((count) => count + 1);
          setWaitingForReplay(true);
          onGoal();
          return;
        }

        nextRound();
        // A full train first crosses the whole screen; the celebration waits for it.
      }, trainFull ? Math.max(showAnswerFor, TRAIN_PARADE.start + TRAIN_PARADE.run + 250) : showAnswerFor);
      return;
    }

    setWobble((current) => ({ index: itemIndex, key: (current?.key ?? 0) + 1 }));

    if (!wrong.includes(itemIndex)) {
      setWrong((list) => [...list, itemIndex]);
    }

    if (soundEnabled) {
      sfx.oops();
    }

    say(target, 420);
  };

  return { round, target, wrong, wobble, solved, score, cargo, trips, say, choose };
}
