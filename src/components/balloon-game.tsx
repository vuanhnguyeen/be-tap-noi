"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { Star, Volume2 } from "lucide-react";
import type { LearningItem } from "@/types/learning";
import { Burst } from "@/components/burst";
import { LearningImage } from "@/components/learning-image";
import { Mascot } from "@/components/mascot";
import { GAME_GOAL, pickChoices, shuffle } from "@/lib/game-round";
import { hasUserActivation, sfx } from "@/lib/sfx";

const BALLOON_COLORS = ["#FF6B6B", "#FFA62B", "#FFD43B", "#4CD78A", "#5AB2FF", "#A98BFF", "#FF86BE"];
const BALLOON_COUNT = 4;
/** Where each balloon is in its climb when the round starts, so they never rise in a line. */
const PHASES = [0.06, 0.3, 0.54, 0.78];

type Balloon = {
  itemIndex: number;
  lane: number;
  color: string;
  /** Seconds for one trip from the bottom to the top. */
  duration: number;
  phase: number;
};

type Round = {
  id: number;
  target: number;
  balloons: Balloon[];
};

function makeRound(length: number, previousTarget: number | null, id: number): Round {
  const { target, options } = pickChoices(length, previousTarget, BALLOON_COUNT);
  const lanes = shuffle(Array.from({ length: options.length }, (_, index) => index));
  const phases = shuffle(PHASES);
  const colors = shuffle(BALLOON_COLORS);

  return {
    id,
    target,
    balloons: options.map((itemIndex, index) => ({
      itemIndex,
      lane: lanes[index] ?? index,
      color: colors[index] ?? BALLOON_COLORS[0],
      duration: 6.5 + Math.random() * 1.5,
      phase: phases[index] ?? 0,
    })),
  };
}

type BalloonGameProps = {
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

/**
 * "Bắt bóng bay": pictures float up inside balloons. Hear the word, pop the right balloon.
 * Wrong balloons just wobble and keep floating — there is no way to lose.
 */
export function BalloonGame({ items, soundEnabled, isPlaying, play, stop, onCorrect, onGoal, paused = false }: BalloonGameProps) {
  const [round, setRound] = useState<Round | null>(null);
  const [wrong, setWrong] = useState<number[]>([]);
  const [wobble, setWobble] = useState<{ index: number; key: number } | null>(null);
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
    setWobble(null);
    setSolved(false);
  }, [items.length]);

  useEffect(() => {
    const id = window.setTimeout(nextRound, 0);
    return () => window.clearTimeout(id);
  }, [nextRound]);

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

  const tapBalloon = (itemIndex: number) => {
    if (!round || solved || !target) {
      return;
    }

    if (itemIndex === round.target) {
      setSolved(true);
      stop();

      if (soundEnabled) {
        sfx.balloonPop();
        window.setTimeout(() => sfx.yay(), 160);
      }

      say(target, 650);
      onCorrect(target);
      const nextScore = score + 1;
      setScore(nextScore);

      timerRef.current = window.setTimeout(() => {
        if (nextScore >= GAME_GOAL) {
          // Hold here until the celebration is closed ("Chơi tiếp"), so nothing plays behind it.
          setScore(0);
          setWaitingForReplay(true);
          onGoal();
          return;
        }

        nextRound();
      }, 2300);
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

  if (!round || !target) {
    return <div className="balloons balloons--loading" aria-hidden="true" />;
  }

  return (
    <div className="balloons" data-solved={solved}>
      <div className="quiz-prompt">
        <Mascot mood={solved ? "happy" : isPlaying ? "talking" : "idle"} className="quiz-mascot" />
        <button
          type="button"
          className="quiz-ask"
          onClick={() => say(target)}
          aria-label={`Nghe lại: bé bắt bóng có ${target.name}`}
          data-playing={isPlaying}
        >
          <span className="quiz-ask-label">{solved ? "Bụp! Bé bắt được rồi!" : "Bé bắt quả bóng có:"}</span>
          <span className="quiz-ask-word">{target.name}</span>
          <span className="quiz-ask-speaker"><Volume2 aria-hidden="true" /></span>
        </button>
      </div>

      <div className="balloon-sky" key={round.id}>
        <span className="balloon-sky-cloud balloon-sky-cloud--1" aria-hidden="true" />
        <span className="balloon-sky-cloud balloon-sky-cloud--2" aria-hidden="true" />
        {round.balloons.map((balloon) => {
          const item = items[balloon.itemIndex];
          const isTarget = balloon.itemIndex === round.target;
          const state = solved
            ? isTarget ? "popped" : "away"
            : wrong.includes(balloon.itemIndex) ? "wrong" : "floating";

          return (
            <button
              key={item.id}
              type="button"
              className="balloon"
              data-state={state}
              data-lane={balloon.lane}
              disabled={solved}
              aria-label={item.name}
              onClick={() => tapBalloon(balloon.itemIndex)}
              style={
                {
                  "--balloon": balloon.color,
                  "--rise": `${balloon.duration}s`,
                  "--rise-delay": `${-balloon.phase * balloon.duration}s`,
                  "--sway": `${2.2 + balloon.lane * 0.3}s`,
                  "--lane": balloon.lane,
                  "--lanes": round.balloons.length,
                } as CSSProperties
              }
            >
              <span
                className="balloon-sway"
                key={wobble?.index === balloon.itemIndex ? `w${wobble.key}` : "still"}
                data-wobble={wobble?.index === balloon.itemIndex}
              >
                <span className="balloon-skin">
                  <span className="balloon-window">
                    <LearningImage item={item} size="tile" />
                  </span>
                </span>
                <svg className="balloon-string" viewBox="0 0 20 60" aria-hidden="true">
                  <path d="M10 0 C 2 15, 18 30, 10 45 S 6 58, 10 60" />
                </svg>
                {state === "popped" ? (
                  <>
                    <span className="balloon-prize"><LearningImage item={item} size="tile" /></span>
                    <Burst burstKey={round.id * 10 + 3} count={20} spread={140} />
                  </>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>

      <div className="quiz-score" aria-label={`Đã bắt được ${score} trên ${GAME_GOAL} quả bóng`}>
        {Array.from({ length: GAME_GOAL }, (_, index) => (
          <Star key={index} aria-hidden="true" data-on={index < score} />
        ))}
      </div>
    </div>
  );
}
