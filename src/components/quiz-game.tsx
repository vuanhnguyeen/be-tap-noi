"use client";

import type { CSSProperties } from "react";
import { Burst } from "@/components/burst";
import { GamePrompt, GameScore } from "@/components/game-parts";
import { LearningImage } from "@/components/learning-image";
import { type TapGameProps, useTapGame } from "@/hooks/use-tap-game";
import { GAME_GOAL, pickChoices } from "@/lib/game-round";
import { sfx } from "@/lib/sfx";

export const QUIZ_GOAL = GAME_GOAL;

type Round = {
  id: number;
  target: number;
  options: number[];
};

function makeRound(length: number, previousTarget: number | null, id: number): Round {
  return { id, ...pickChoices(length, previousTarget, 3) };
}

/** "Ken tìm hình": hear a word, tap the matching picture. No fail states — just try again. */
export function QuizGame(props: TapGameProps) {
  const { items, isPlaying } = props;
  const { round, target, wobble, solved, score, say, choose, cargo, trips } = useTapGame({
    ...props,
    makeRound,
    successSound: sfx.yay,
    sayAgainAfter: 450,
    showAnswerFor: 2000,
  });

  if (!round || !target) {
    return <div className="quiz quiz--loading" aria-hidden="true" />;
  }

  return (
    <div className="quiz" data-solved={solved}>
      <GamePrompt
        target={target}
        solved={solved}
        isPlaying={isPlaying}
        askLabel="Ken tìm giúp Bông nhé:"
        solvedLabel="Đúng rồi! Giỏi quá!"
        ariaVerb="Ken tìm"
        onReplay={() => say(target)}
      />

      <div className="quiz-options" data-count={round.options.length} key={round.id}>
        {round.options.map((optionIndex, position) => {
          const option = items[optionIndex];
          const state = solved && optionIndex === round.target
            ? "right"
            : solved
                ? "faded"
                : "idle";

          return (
            <button
              key={`${option.id}-${wobble?.index === optionIndex ? wobble.key : 0}`}
              type="button"
              className="quiz-tile"
              data-state={state}
              data-wobble={wobble?.index === optionIndex}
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

      <GameScore score={score} cargo={cargo.map((index) => items[index])} trip={trips} label="Đã tìm đúng" unit="hình" />
    </div>
  );
}
