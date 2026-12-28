"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import type { LearningItem } from "@/types/learning";
import { Burst } from "@/components/burst";
import { MascotBubble } from "@/components/game-parts";
import { LearningImage } from "@/components/learning-image";
import type { TapGameProps } from "@/hooks/use-tap-game";
import { shuffle } from "@/lib/game-round";
import { hasUserActivation, sfx } from "@/lib/sfx";

const HIDERS = 4;
/** Bush spots in the meadow, in % of the field. Four get a friend, the rest are empty. */
const SPOTS = [
  { x: 22, y: 24 },
  { x: 72, y: 18 },
  { x: 48, y: 46 },
  { x: 20, y: 70 },
  { x: 76, y: 68 },
  { x: 50, y: 86 },
];
/** The torch reveals a friend when its centre comes this close (fraction of the light radius). */
const REVEAL_DISTANCE = 0.6;

type Round = {
  id: number;
  /** One entry per spot: item index, or null for an empty bush. */
  spots: (number | null)[];
};

function makeRound(length: number, id: number): Round {
  const picked = shuffle(Array.from({ length }, (_, index) => index)).slice(0, Math.min(HIDERS, length));
  const spots = shuffle([...picked, ...Array<null>(SPOTS.length - picked.length).fill(null)]);
  return { id, spots };
}

/**
 * "Đèn pin": night time. The child drags a torch light around; friends hiding in the
 * bushes jump out ("Ú òa!") when the light finds them. No wrong moves, just exploring.
 */
export function TorchGame({ items, soundEnabled, isPlaying, play, stop, onCorrect, onGoal, paused = false }: TapGameProps) {
  const [round, setRound] = useState<Round | null>(null);
  const [found, setFound] = useState<number[]>([]);
  const [light, setLight] = useState({ x: 50, y: 64 });
  const [moved, setMoved] = useState(false);
  const [waitingForReplay, setWaitingForReplay] = useState(false);
  const fieldRef = useRef<HTMLDivElement>(null);
  const foundRef = useRef<number[]>([]);
  const timers = useRef<number[]>([]);

  const hiders = round ? round.spots.filter((item): item is number => item !== null) : [];
  const left = hiders.length - found.length;
  const done = round !== null && left === 0;

  const newRound = () => {
    setRound((previous) => makeRound(items.length, (previous?.id ?? 0) + 1));
    foundRef.current = [];
    setFound([]);
    setMoved(false);
    setLight({ x: 50, y: 64 });
  };

  useEffect(() => {
    const id = window.setTimeout(newRound, 0);
    const pending = timers.current;
    return () => {
      window.clearTimeout(id);
      pending.forEach((timer) => window.clearTimeout(timer));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- first round once on mount
  }, []);

  // Celebration closed with "Chơi tiếp": hide everyone again.
  useEffect(() => {
    if (!waitingForReplay || paused) {
      return;
    }

    const id = window.setTimeout(() => {
      setWaitingForReplay(false);
      newRound();
    }, 0);

    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- newRound only resets state
  }, [paused, waitingForReplay]);

  const reveal = (item: LearningItem, itemIndex: number) => {
    foundRef.current = [...foundRef.current, itemIndex];
    setFound(foundRef.current);
    stop();

    if (soundEnabled) {
      sfx.boing();
      timers.current.push(window.setTimeout(() => void play(item), 450));
    }

    onCorrect(item);

    if (round && foundRef.current.length === round.spots.filter((entry) => entry !== null).length) {
      timers.current.push(
        window.setTimeout(() => {
          setWaitingForReplay(true);
          onGoal();
        }, 2200),
      );
    }
  };

  const shine = (event: PointerEvent<HTMLDivElement>) => {
    const field = fieldRef.current;

    if (!field || !round || paused) {
      return;
    }

    const rect = field.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    setLight({ x, y });
    setMoved(true);

    // Light radius in px is set in CSS as min(26cqw, 20cqh); use the same here.
    const radius = Math.min(rect.width * 0.26, rect.height * 0.2);

    round.spots.forEach((itemIndex, spot) => {
      if (itemIndex === null || foundRef.current.includes(itemIndex)) {
        return;
      }

      const dx = ((SPOTS[spot].x - x) / 100) * rect.width;
      const dy = ((SPOTS[spot].y - y) / 100) * rect.height;

      if (Math.hypot(dx, dy) < radius * REVEAL_DISTANCE) {
        reveal(items[itemIndex], itemIndex);
      }
    });
  };

  useEffect(() => {
    if (round && hasUserActivation() && soundEnabled) {
      // A gentle "where is everyone?" cue at the start of each round.
      sfx.peek();
    }
  }, [round, soundEnabled]);

  if (!round) {
    return <div className="torch torch--loading" aria-hidden="true" />;
  }

  return (
    <div className="torch" data-done={done}>
      <MascotBubble
        label={done ? "Tìm được hết rồi!" : "Ken soi đèn tìm bạn nhé"}
        word={done ? "Giỏi quá!" : left === hiders.length ? `Có ${left} bạn trốn` : `Còn ${left} bạn`}
        mood={done ? "happy" : isPlaying ? "talking" : "idle"}
      />

      <div
        className="night"
        ref={fieldRef}
        key={round.id}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          shine(event);
        }}
        onPointerMove={(event) => {
          if (event.pointerType === "mouse" || event.currentTarget.hasPointerCapture(event.pointerId)) {
            shine(event);
          }
        }}
        style={{ "--lx": `${light.x}%`, "--ly": `${light.y}%` } as CSSProperties}
        role="application"
        aria-label="Rê ngón tay để soi đèn"
      >
        <span className="night-moon" aria-hidden="true" />
        {SPOTS.map((spot, index) => {
          const itemIndex = round.spots[index];
          const isFound = itemIndex !== null && found.includes(itemIndex);

          return (
            <span
              key={index}
              className="night-spot"
              data-found={isFound}
              style={{ left: `${spot.x}%`, top: `${spot.y}%`, "--n": index } as CSSProperties}
            >
              {itemIndex !== null ? (
                <span className="night-friend">
                  <LearningImage item={items[itemIndex]} size="tile" />
                </span>
              ) : null}
              <span className="night-bush" aria-hidden="true" />
              {isFound ? (
                <>
                  <span className="night-ua" aria-hidden="true">Ú òa!</span>
                  <Burst burstKey={round.id * 100 + index + 1} count={14} spread={90} />
                </>
              ) : null}
            </span>
          );
        })}
        <span className="night-dark" aria-hidden="true" />
        {found.map((itemIndex) => {
          const spot = SPOTS[round.spots.indexOf(itemIndex)];
          return (
            <span key={itemIndex} className="night-glow" style={{ left: `${spot.x}%`, top: `${spot.y}%` }} aria-hidden="true" />
          );
        })}
        {!moved ? <span className="night-hint" aria-hidden="true">👆</span> : null}
      </div>

      <div className="torch-found" aria-label={`Đã tìm được ${found.length} trên ${hiders.length} bạn`}>
        {hiders.map((itemIndex, index) => {
          const shown = found[index];
          return (
            <span key={itemIndex} className="torch-slot" data-on={shown !== undefined}>
              {shown !== undefined ? <LearningImage item={items[shown]} size="tile" /> : "?"}
            </span>
          );
        })}
      </div>
    </div>
  );
}
