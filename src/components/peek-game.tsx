"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Burst } from "@/components/burst";
import { GamePrompt, GameScore } from "@/components/game-parts";
import { LearningImage } from "@/components/learning-image";
import { type TapGameProps, useTapGame } from "@/hooks/use-tap-game";
import { pickChoices, shuffle } from "@/lib/game-round";
import { sfx } from "@/lib/sfx";

const HOLE_COUNT = 6;
const CHOICES = 4;
const RING_COLORS = ["#FF8A5B", "#FFC93C", "#6FD66B", "#5AB2FF", "#B98BFF", "#FF7EB6"];

/** Slow on purpose for 2-year-olds: each head stays up ~3 s, a new one every 1.5 s. */
const STAY_UP_MS = 3000;
const POP_EVERY_MS = 1500;
const FIRST_POP_MS = 700;
/** The word to find pops up at least every third time. */
const MAX_POPS_WITHOUT_TARGET = 2;

type Round = {
  id: number;
  target: number;
  /** One entry per burrow: the item hiding there, or null for an empty burrow. */
  holes: (number | null)[];
  colors: string[];
};

function makeRound(length: number, previousTarget: number | null, id: number): Round {
  const { target, options } = pickChoices(length, previousTarget, CHOICES);
  const holes = shuffle([...options, ...Array<null>(Math.max(0, HOLE_COUNT - options.length)).fill(null)]);

  return { id, target, holes, colors: shuffle(RING_COLORS) };
}

/**
 * "Thú ló đầu": pictures take turns peeking out of burrows. Hear the word and tap the
 * right one while it is up. A wrong one just wiggles and ducks back down.
 */
export function PeekGame(props: TapGameProps) {
  const { items, isPlaying, soundEnabled, paused = false } = props;
  const { round, target, wrong, wobble, solved, score, say, choose, cargo, trips } = useTapGame({
    ...props,
    makeRound,
    successSound: () => {
      sfx.boing();
      window.setTimeout(() => sfx.yay(), 220);
    },
    sayAgainAfter: 800,
    showAnswerFor: 2600,
  });

  // Which items have their heads up right now, for which round.
  const [up, setUp] = useState<{ roundId: number; items: number[] }>({ roundId: 0, items: [] });
  const upRef = useRef(up);
  const wrongRef = useRef(wrong);

  useEffect(() => {
    wrongRef.current = wrong;
  }, [wrong]);

  const roundId = round?.id;
  const visible = round && up.roundId === round.id ? up.items : [];

  // The pop-up show: runs until the right one is caught or a celebration covers the game.
  useEffect(() => {
    if (!round || solved || paused) {
      return;
    }

    const timers: number[] = [];
    let popsWithoutTarget = 0;

    const show = (items: number[]) => {
      upRef.current = { roundId: round.id, items };
      setUp(upRef.current);
    };

    const current = () => (upRef.current.roundId === round.id ? upRef.current.items : []);

    const popOnce = () => {
      const isUp = current();
      const hidden = round.holes.filter(
        (item): item is number => item !== null && !isUp.includes(item) && !wrongRef.current.includes(item),
      );

      if (!hidden.length) {
        return;
      }

      const others = hidden.filter((item) => item !== round.target);
      const targetReady = hidden.includes(round.target);
      const pickTarget =
        targetReady && (popsWithoutTarget >= MAX_POPS_WITHOUT_TARGET || !others.length || Math.random() < 0.4);
      const item = pickTarget ? round.target : others[Math.floor(Math.random() * others.length)];

      popsWithoutTarget = item === round.target ? 0 : popsWithoutTarget + 1;
      show([...isUp, item]);

      if (soundEnabled) {
        sfx.peek();
      }

      timers.push(window.setTimeout(() => show(current().filter((entry) => entry !== item)), STAY_UP_MS));
    };

    timers.push(window.setTimeout(popOnce, FIRST_POP_MS));
    const interval = window.setInterval(popOnce, POP_EVERY_MS);

    return () => {
      window.clearInterval(interval);
      timers.forEach((timer) => window.clearTimeout(timer));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- restart only for a new round, a catch or a pause
  }, [roundId, solved, paused]);

  if (!round || !target) {
    return <div className="peek peek--loading" aria-hidden="true" />;
  }

  const tap = (item: number) => {
    if (!visible.includes(item) || solved) {
      return;
    }

    choose(item);

    // A wrong one gets a fright and ducks straight back down.
    if (item !== round.target) {
      window.setTimeout(() => {
        const { roundId: id, items: list } = upRef.current;

        if (id === round.id) {
          upRef.current = { roundId: id, items: list.filter((entry) => entry !== item) };
          setUp(upRef.current);
        }
      }, 450);
    }
  };

  return (
    <div className="peek" data-solved={solved}>
      <GamePrompt
        target={target}
        solved={solved}
        isPlaying={isPlaying}
        askLabel="Ken chạm khi thấy:"
        solvedLabel="Bắt được rồi! Giỏi quá!"
        ariaVerb="Ken tìm"
        onReplay={() => say(target)}
      />

      <div className="meadow" key={round.id}>
        <span className="meadow-flowers" aria-hidden="true" />
        {round.holes.map((item, hole) => {
          const isTarget = item === round.target;
          const isUp = item !== null && (solved ? isTarget : visible.includes(item));
          const state = item === null
            ? "empty"
            : solved && isTarget
              ? "caught"
              : wrong.includes(item)
                ? "wrong"
                : "hiding";

          return (
            <div
              key={hole}
              className="burrow"
              style={{ "--ring": round.colors[hole % round.colors.length], "--n": hole } as CSSProperties}
            >
              <span className="burrow-hole" aria-hidden="true" />
              <div className="burrow-pit">
                {item !== null ? (
                  <button
                    type="button"
                    className="peeker"
                    data-up={isUp}
                    data-state={state}
                    disabled={!isUp || solved}
                    tabIndex={isUp ? 0 : -1}
                    aria-hidden={!isUp}
                    aria-label={items[item].name}
                    onClick={() => tap(item)}
                  >
                    <span
                      className="peeker-wiggle"
                      key={wobble?.index === item ? `w${wobble.key}` : "still"}
                      data-wobble={wobble?.index === item}
                    >
                      <span className="peeker-ear peeker-ear--left" aria-hidden="true" />
                      <span className="peeker-ear peeker-ear--right" aria-hidden="true" />
                      <span className="peeker-face">
                        <LearningImage item={items[item]} size="tile" />
                      </span>
                    </span>
                  </button>
                ) : null}
              </div>
              {state === "caught" ? <Burst burstKey={round.id * 10 + 5} count={18} spread={120} /> : null}
            </div>
          );
        })}

        {solved ? (
          <span className="peek-prize" aria-hidden="true">
            <LearningImage item={target} size="tile" />
          </span>
        ) : null}
      </div>

      <GameScore score={score} cargo={cargo.map((index) => items[index])} trip={trips} label="Đã bắt được" unit="bạn ló đầu" />
    </div>
  );
}
