"use client";

import type { CSSProperties } from "react";
import type { LearningItem } from "@/types/learning";
import { Burst } from "@/components/burst";
import { GamePrompt, GameScore } from "@/components/game-parts";
import { LearningImage } from "@/components/learning-image";
import { type TapGameProps, useTapGame } from "@/hooks/use-tap-game";
import { pickChoices } from "@/lib/game-round";
import { sfx } from "@/lib/sfx";

type Round = {
  id: number;
  target: number;
  options: number[];
};

function makeRound(length: number, previousTarget: number | null, id: number): Round {
  return { id, ...pickChoices(length, previousTarget, 3) };
}

/** Shows only the left or right half of a picture (the picture keeps its full size). */
function Half({ item, side }: { item: LearningItem; side: "left" | "right" }) {
  return (
    <span className={`half half--${side}`}>
      <span className="half-inner">
        <LearningImage item={item} size="tile" />
      </span>
    </span>
  );
}

/**
 * "Ghép hình": the left half of a picture waits on the board. Tap the right half that
 * completes it; the pieces join, the picture bounces and Bông says its name.
 */
export function PuzzleGame(props: TapGameProps) {
  const { items, isPlaying } = props;
  const { round, target, wrong, wobble, solved, score, say, choose, cargo, trips } = useTapGame({
    ...props,
    makeRound,
    successSound: () => {
      sfx.pop();
      window.setTimeout(() => sfx.yay(), 220);
    },
    sayAgainAfter: 700,
    showAnswerFor: 2400,
  });

  if (!round || !target) {
    return <div className="puzzle puzzle--loading" aria-hidden="true" />;
  }

  return (
    <div className="puzzle" data-solved={solved}>
      <GamePrompt
        target={target}
        solved={solved}
        isPlaying={isPlaying}
        askLabel="Mảnh nào ghép vào đây?"
        solvedLabel="Ghép đúng rồi!"
        ariaVerb="Ken ghép"
        onReplay={() => say(target)}
      />

      <div className="puzzle-board" key={round.id}>
        <span className="puzzle-picture">
          <Half item={target} side="left" />
          {solved ? (
            <span className="puzzle-fit"><Half item={target} side="right" /></span>
          ) : (
            <span className="puzzle-hole" aria-hidden="true">?</span>
          )}
        </span>
        {solved ? <Burst burstKey={round.id * 10 + 6} count={20} spread={160} /> : null}
      </div>

      <div className="puzzle-pieces" key={`pieces-${round.id}`}>
        {round.options.map((optionIndex, position) => {
          const option = items[optionIndex];
          const state = solved
            ? optionIndex === round.target ? "used" : "faded"
            : wrong.includes(optionIndex) ? "wrong" : "idle";

          return (
            <button
              key={option.id}
              type="button"
              className="puzzle-piece"
              data-state={state}
              disabled={solved}
              aria-label={`Nửa hình ${option.name}`}
              onClick={() => choose(optionIndex)}
              style={{ "--n": position } as CSSProperties}
            >
              <span
                className="puzzle-piece-wiggle"
                key={wobble?.index === optionIndex ? `w${wobble.key}` : "still"}
                data-wobble={wobble?.index === optionIndex}
              >
                <Half item={option} side="right" />
              </span>
            </button>
          );
        })}
      </div>

      <GameScore score={score} cargo={cargo.map((index) => items[index])} trip={trips} label="Đã ghép đúng" unit="hình" />
    </div>
  );
}
