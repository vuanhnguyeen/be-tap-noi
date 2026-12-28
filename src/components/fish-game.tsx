"use client";

import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { Burst } from "@/components/burst";
import { GamePrompt, GameScore } from "@/components/game-parts";
import { LearningImage } from "@/components/learning-image";
import { type TapGameProps, useTapGame } from "@/hooks/use-tap-game";
import { createSwimmers, placeSwimmers, startSwimming, type Swimmer } from "@/lib/fish-swim";
import { pickChoices, shuffle } from "@/lib/game-round";
import { sfx } from "@/lib/sfx";

const FISH_COUNT = 4;
const FISH_COLORS = ["#FF8A5B", "#FFC93C", "#6FD66B", "#5AB2FF", "#B98BFF", "#FF7EB6"];
/** How far along its swim each fish is when the round starts, so they never line up. */
const PHASES = [0.12, 0.37, 0.62, 0.87];

type Fish = {
  itemIndex: number;
  /** Row in the pond, 0 = top. */
  row: number;
  color: string;
  /** Where across the pond it starts, 0–1. */
  phase: number;
  /** Starts out swimming right-to-left (alternate rows). */
  leftward: boolean;
};

type Round = {
  id: number;
  target: number;
  fish: Fish[];
};

function makeRound(length: number, previousTarget: number | null, id: number): Round {
  const { target, options } = pickChoices(length, previousTarget, FISH_COUNT);
  const rows = shuffle(Array.from({ length: options.length }, (_, index) => index));
  const phases = shuffle(PHASES);
  const colors = shuffle(FISH_COLORS);

  return {
    id,
    target,
    fish: options.map((itemIndex, index) => {
      const row = rows[index] ?? index;

      return {
        itemIndex,
        row,
        color: colors[index] ?? FISH_COLORS[0],
        phase: phases[index] ?? 0,
        leftward: row % 2 === 1,
      };
    }),
  };
}

/** Bubbles and seaweed are fixed decoration: positions never change. */
const BUBBLES = [
  { left: "8%", size: 14, duration: 6, delay: 0 },
  { left: "22%", size: 9, duration: 5, delay: -2 },
  { left: "47%", size: 12, duration: 7, delay: -4 },
  { left: "63%", size: 8, duration: 5.5, delay: -1 },
  { left: "81%", size: 15, duration: 6.5, delay: -3 },
  { left: "93%", size: 10, duration: 5, delay: -2.5 },
];

/**
 * "Câu cá": fish carrying pictures swim across a pond. Hear the word, tap the right fish
 * and a fishing line drops down and reels it up, while the others get a fright and dash away.
 * Wrong fish just wiggle and swim on.
 */
export function FishGame(props: TapGameProps) {
  const { items, isPlaying } = props;
  const { round, target, wrong, wobble, solved, score, say, choose, cargo, trips } = useTapGame({
    ...props,
    makeRound,
    successSound: () => {
      // The other fish dart away, then the caught one is pulled out with a splash.
      window.setTimeout(() => sfx.swish(), 200);
      window.setTimeout(() => sfx.splash(), 420);
      window.setTimeout(() => sfx.yay(), 900);
    },
    sayAgainAfter: 1300,
    showAnswerFor: 2900,
  });

  const pondRef = useRef<HTMLDivElement>(null);
  const fishRefs = useRef(new Map<number, HTMLButtonElement>());
  const swimRef = useRef<{ roundId: number; swimmers: Swimmer[] } | null>(null);
  const roundId = round?.id;

  // Let the fish swim. They stop where they are once the right one is caught.
  useLayoutEffect(() => {
    const pond = pondRef.current;

    if (!round || !pond) {
      return;
    }

    const elements = round.fish.map((fish) => fishRefs.current.get(fish.itemIndex) as HTMLButtonElement);

    if (swimRef.current?.roundId !== round.id) {
      swimRef.current = {
        roundId: round.id,
        swimmers: createSwimmers(
          round.fish.length,
          round.fish.map((fish) => fish.row),
          round.fish.map((fish) => fish.phase),
          round.fish.map((fish) => fish.leftward),
        ),
      };
    }

    const { swimmers } = swimRef.current;
    placeSwimmers(pond, elements, swimmers);

    if (solved || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    return startSwimming(pond, elements, swimmers);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- restart only for a new round or when it is solved
  }, [roundId, solved]);

  if (!round || !target) {
    return <div className="fishing fishing--loading" aria-hidden="true" />;
  }

  return (
    <div className="fishing" data-solved={solved}>
      <GamePrompt
        target={target}
        solved={solved}
        isPlaying={isPlaying}
        askLabel="Ken câu con cá có:"
        solvedLabel="Tõm! Ken câu được rồi!"
        ariaVerb="Ken câu con cá có"
        onReplay={() => say(target)}
      />

      <div className="pond" key={round.id} ref={pondRef}>
        <span className="pond-rays" aria-hidden="true" />
        <span className="pond-waves" aria-hidden="true" />
        {BUBBLES.map((bubble, index) => (
          <span
            key={index}
            className="pond-bubble"
            aria-hidden="true"
            style={
              {
                left: bubble.left,
                "--size": `${bubble.size}px`,
                "--duration": `${bubble.duration}s`,
                "--delay": `${bubble.delay}s`,
              } as CSSProperties
            }
          />
        ))}
        <span className="pond-sand" aria-hidden="true" />
        <span className="pond-weed pond-weed--1" aria-hidden="true" />
        <span className="pond-weed pond-weed--2" aria-hidden="true" />
        <span className="pond-weed pond-weed--3" aria-hidden="true" />
        <span className="pond-weed pond-weed--4" aria-hidden="true" />

        {round.fish.map((fish) => {
          const item = items[fish.itemIndex];
          const isTarget = fish.itemIndex === round.target;
          const state = solved
            ? isTarget ? "caught" : "away"
            : wrong.includes(fish.itemIndex) ? "wrong" : "swimming";

          return (
            <button
              key={item.id}
              type="button"
              className="fish"
              data-state={state}
              ref={(element) => {
                if (element) {
                  fishRefs.current.set(fish.itemIndex, element);
                } else {
                  fishRefs.current.delete(fish.itemIndex);
                }
              }}
              disabled={solved}
              aria-label={item.name}
              onClick={() => choose(fish.itemIndex)}
              style={
                {
                  "--fish": fish.color,
                  "--row": fish.row,
                  "--bob": `${1.8 + fish.row * 0.25}s`,
                } as CSSProperties
              }
            >
              <span
                className="fish-bob"
                key={wobble?.index === fish.itemIndex ? `w${wobble.key}` : "still"}
                data-wobble={wobble?.index === fish.itemIndex}
              >
                {state === "caught" ? <span className="fish-line" aria-hidden="true" /> : null}
                <span className="fish-turn">
                  <svg className="fish-body" viewBox="0 0 160 100" aria-hidden="true">
                    <path className="fish-fin" d="M6 16 L44 50 L6 84 Q18 50 6 16Z" />
                    <path className="fish-fin" d="M66 16 Q90 -4 114 18Z" />
                    <path className="fish-fin" d="M80 82 Q96 102 112 84Z" />
                    <ellipse className="fish-skin" cx="92" cy="50" rx="62" ry="40" />
                    <ellipse cx="86" cy="26" rx="38" ry="9" fill="#fff" opacity=".28" />
                    <circle cx="136" cy="42" r="8" fill="#fff" />
                    <circle cx="138" cy="42" r="4.5" fill="#3b2c4a" />
                    <path d="M146 60 q5 4 9 0" fill="none" stroke="#3b2c4a" strokeWidth="3" strokeLinecap="round" />
                  </svg>
                  <span className="fish-window">
                    <LearningImage item={item} size="tile" />
                  </span>
                </span>
              </span>
              {state === "caught" ? <Burst burstKey={round.id * 10 + 7} count={16} spread={110} /> : null}
            </button>
          );
        })}

        {solved ? (
          <span className="fish-prize" aria-hidden="true">
            <LearningImage item={target} size="tile" />
            <Burst burstKey={round.id * 10 + 9} count={22} spread={160} />
          </span>
        ) : null}
      </div>

      <GameScore score={score} cargo={cargo.map((index) => items[index])} trip={trips} label="Đã câu được" unit="con cá" />
    </div>
  );
}
