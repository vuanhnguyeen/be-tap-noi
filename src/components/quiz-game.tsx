"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { Star, Volume2 } from "lucide-react";
import type { LearningItem } from "@/types/learning";
import { Burst } from "@/components/burst";
import { LearningImage } from "@/components/learning-image";
import { Mascot } from "@/components/mascot";
import { GAME_GOAL, pickChoices } from "@/lib/game-round";
import { hasUserActivation, sfx } from "@/lib/sfx";

export const QUIZ_GOAL = GAME_GOAL;

type Round = {
  id: number;
  target: number;
  options: number[];
};

function makeRound(length: number, previousTarget: number | null, id: number): Round {
  return { id, ...pickChoices(length, previousTarget, 3) };
}

type QuizGameProps = {
  items: LearningItem[];
  soundEnabled: boolean;
  isPlaying: boolean;
  play: (item: LearningItem) => Promise<void>;
  stop: () => void;
  onCorrect: (item: LearningItem) => void;
  onGoal: () => void;
  /** True while a celebration covers the game. */
  paused?: boolean;
};

/** "Bé tìm hình": hear a word, tap the matching picture. No fail states — just try again. */
export function QuizGame({ items, soundEnabled, isPlaying, play, stop, onCorrect, onGoal, paused = false }: QuizGameProps) {
  const [round, setRound] = useState<Round | null>(null);
  const [wrong, setWrong] = useState<number[]>([]);
  const [solved, setSolved] = useState(false);
  const [score, setScore] = useState(0);
  const [waitingForReplay, setWaitingForReplay] = useState(false);
  const timerRef = useRef<number | null>(null);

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
    setRound((previous) => makeRound(items.length, previous?.target ?? null, (previous?.id ?? 0) + 1));
    setWrong([]);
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
      say(items[round.target], 350);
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

  const choose = (index: number) => {
    if (!round || solved || !target) {
      return;
    }

    if (index === round.target) {
      setSolved(true);
      stop();

      if (soundEnabled) {
        sfx.yay();
      }

      say(target, 450);
      onCorrect(target);
      const nextScore = score + 1;
      setScore(nextScore);

      timerRef.current = window.setTimeout(() => {
        if (nextScore >= QUIZ_GOAL) {
          // Hold here until the celebration is closed ("Chơi tiếp"), so nothing plays behind it.
          setScore(0);
          setWaitingForReplay(true);
          onGoal();
          return;
        }

        nextRound();
      }, 2000);
      return;
    }

    if (wrong.includes(index)) {
      return;
    }

    setWrong((list) => [...list, index]);

    if (soundEnabled) {
      sfx.oops();
    }

    say(target, 420);
  };

  if (!round || !target) {
    return <div className="quiz quiz--loading" aria-hidden="true" />;
  }

  return (
    <div className="quiz" data-solved={solved}>
      <div className="quiz-prompt">
        <Mascot mood={solved ? "happy" : isPlaying ? "talking" : "idle"} className="quiz-mascot" />
        <button
          type="button"
          className="quiz-ask"
          onClick={() => say(target)}
          aria-label={`Nghe lại: bé tìm ${target.name}`}
          data-playing={isPlaying}
        >
          <span className="quiz-ask-label">{solved ? "Đúng rồi! Giỏi quá!" : "Bé tìm giúp Bông nhé:"}</span>
          <span className="quiz-ask-word">{target.name}</span>
          <span className="quiz-ask-speaker"><Volume2 aria-hidden="true" /></span>
        </button>
      </div>

      <div className="quiz-options" data-count={round.options.length} key={round.id}>
        {round.options.map((optionIndex, position) => {
          const option = items[optionIndex];
          const state = solved && optionIndex === round.target
            ? "right"
            : wrong.includes(optionIndex)
              ? "wrong"
              : solved
                ? "faded"
                : "idle";

          return (
            <button
              key={option.id}
              type="button"
              className="quiz-tile"
              data-state={state}
              style={{ "--n": position } as CSSProperties}
              onClick={() => choose(optionIndex)}
              aria-label={option.name}
              disabled={solved}
            >
              <LearningImage item={option} size="tile" />
              {state === "right" ? <Burst burstKey={round.id * 10 + 1} count={18} spread={130} /> : null}
            </button>
          );
        })}
      </div>

      <div className="quiz-score" aria-label={`Đã tìm đúng ${score} trên ${QUIZ_GOAL} hình`}>
        {Array.from({ length: QUIZ_GOAL }, (_, index) => (
          <Star key={index} aria-hidden="true" data-on={index < score} />
        ))}
      </div>
    </div>
  );
}
