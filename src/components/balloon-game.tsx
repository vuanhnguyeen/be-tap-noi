"use client";

import type { CSSProperties } from "react";
import { Burst } from "@/components/burst";
import { GamePrompt, GameScore } from "@/components/game-parts";
import { LearningImage } from "@/components/learning-image";
import { type TapGameProps, useTapGame } from "@/hooks/use-tap-game";
import { pickChoices, shuffle } from "@/lib/game-round";
import { sfx } from "@/lib/sfx";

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

/**
 * "Bắt bóng bay": pictures float up inside balloons. Hear the word, pop the right balloon.
 * Wrong balloons just wobble and keep floating — there is no way to lose.
 */
export function BalloonGame(props: TapGameProps) {
  const { items, isPlaying } = props;
  const { round, target, wrong, wobble, solved, score, say, choose: tapBalloon, cargo, trips } = useTapGame({
    ...props,
    makeRound,
    successSound: () => {
      sfx.balloonPop();
      window.setTimeout(() => sfx.yay(), 160);
    },
    sayAgainAfter: 650,
    showAnswerFor: 2300,
  });

  if (!round || !target) {
    return <div className="balloons balloons--loading" aria-hidden="true" />;
  }

  return (
    <div className="balloons" data-solved={solved}>
      <GamePrompt
        target={target}
        solved={solved}
        isPlaying={isPlaying}
        askLabel="Ken bắt quả bóng có:"
        solvedLabel="Bụp! Ken bắt được rồi!"
        ariaVerb="Ken bắt bóng có"
        onReplay={() => say(target)}
      />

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

      <GameScore score={score} cargo={cargo.map((index) => items[index])} trip={trips} label="Đã bắt được" unit="quả bóng" />
    </div>
  );
}
