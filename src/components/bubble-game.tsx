"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Burst } from "@/components/burst";
import { MascotBubble } from "@/components/game-parts";
import { LearningImage } from "@/components/learning-image";
import type { TapGameProps } from "@/hooks/use-tap-game";
import { sfx } from "@/lib/sfx";

const MAX_BUBBLES = 6;
const SPAWN_EVERY_MS = 1400;
/** Horizontal lanes (in % of the sky); a new bubble avoids the last two lanes used. */
const LANES = [4, 22, 40, 58, 74];

type Bubble = {
  id: number;
  item: number;
  lane: number;
  /** Diameter as a share of the sky's width (container units). */
  size: number;
  /** Seconds to float from bottom to top. */
  duration: number;
  /** Negative delay: start part-way up (used for the first few). */
  delay: number;
  sway: number;
  popped: boolean;
};

/**
 * "Bong bóng": free play. Soap bubbles carrying pictures drift up; tap any bubble to pop
 * it and hear the word. No questions, no wrong answers — good for the very youngest.
 */
export function BubbleGame({ items, soundEnabled, isPlaying, play, stop, onCorrect, paused = false }: TapGameProps) {
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const [lastWord, setLastWord] = useState<{ id: number; name: string; x: number; y: number } | null>(null);
  const [pops, setPops] = useState(0);
  const nextId = useRef(1);
  const recentLanes = useRef<number[]>([]);
  const lastItems = useRef<number[]>([]);
  const skyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (paused || !items.length) {
      return;
    }

    const makeBubble = (startPart = 0): Bubble => {
      const freeLanes = LANES.map((_, index) => index).filter((lane) => !recentLanes.current.includes(lane));
      const lane = freeLanes[Math.floor(Math.random() * freeLanes.length)] ?? 0;
      recentLanes.current = [...recentLanes.current.slice(-1), lane];

      const freshItems = items.map((_, index) => index).filter((index) => !lastItems.current.includes(index));
      const pool = freshItems.length ? freshItems : items.map((_, index) => index);
      const item = pool[Math.floor(Math.random() * pool.length)];
      lastItems.current = [...lastItems.current.slice(-(Math.min(4, items.length - 1) - 1)), item];

      const duration = 8 + Math.random() * 3;
      return {
        id: nextId.current++,
        item,
        lane,
        size: 28 + Math.random() * 6,
        duration,
        delay: -startPart * duration,
        sway: 2.2 + Math.random() * 1.2,
        popped: false,
      };
    };

    const add = (startPart = 0) =>
      setBubbles((list) => (list.filter((bubble) => !bubble.popped).length >= MAX_BUBBLES ? list : [...list, makeBubble(startPart)]));

    // A few already on their way up, so the sky is never empty.
    const warmUp = window.setTimeout(() => {
      [0.15, 0.4, 0.62].forEach((part) => add(part));
    }, 0);
    const interval = window.setInterval(() => add(), SPAWN_EVERY_MS);

    return () => {
      window.clearTimeout(warmUp);
      window.clearInterval(interval);
    };
  }, [items, paused]);

  const pop = (bubble: Bubble, element: HTMLElement) => {
    if (bubble.popped) {
      return;
    }

    const item = items[bubble.item];
    const sky = skyRef.current?.getBoundingClientRect();
    const rect = element.getBoundingClientRect();

    setBubbles((list) => list.map((entry) => (entry.id === bubble.id ? { ...entry, popped: true } : entry)));
    setPops((count) => count + 1);

    if (sky) {
      setLastWord({
        id: bubble.id,
        name: item.name,
        x: ((rect.left + rect.width / 2 - sky.left) / sky.width) * 100,
        y: ((rect.top + rect.height / 2 - sky.top) / sky.height) * 100,
      });
    }

    stop();

    if (soundEnabled) {
      sfx.balloonPop();
      window.setTimeout(() => void play(item), 180);
    }

    onCorrect(item);
  };

  return (
    <div className="bubbles">
      <MascotBubble
        label={pops ? "Lại nào! Chạm tiếp nhé" : "Ken chạm bong bóng nào!"}
        word={lastWord ? lastWord.name : "Bụp bụp!"}
        mood={isPlaying ? "talking" : pops ? "happy" : "idle"}
      />

      <div className="bubble-sky" ref={skyRef}>
        {bubbles.map((bubble) => (
          <button
            key={bubble.id}
            type="button"
            className="soap"
            data-popped={bubble.popped}
            aria-label={items[bubble.item].name}
            disabled={bubble.popped}
            onPointerDown={(event) => pop(bubble, event.currentTarget)}
            onAnimationEnd={(event) => {
              // Remove when it floats off the top, or after the pop animation.
              if (event.animationName === "soap-rise" || event.animationName === "soap-pop") {
                setBubbles((list) => list.filter((entry) => entry.id !== bubble.id));
              }
            }}
            style={
              {
                left: `${LANES[bubble.lane]}%`,
                "--size": `${bubble.size}cqw`,
                "--rise": `${bubble.duration}s`,
                "--rise-delay": `${bubble.delay}s`,
                "--sway": `${bubble.sway}s`,
              } as CSSProperties
            }
          >
            <span className="soap-wobble">
              <span className="soap-film">
                <LearningImage item={items[bubble.item]} size="tile" />
              </span>
            </span>
            {bubble.popped ? <Burst burstKey={bubble.id} count={12} spread={80} /> : null}
          </button>
        ))}
        {lastWord ? (
          <span
            key={lastWord.id}
            className="soap-word"
            style={{ left: `${Math.min(80, Math.max(20, lastWord.x))}%`, top: `${Math.max(8, lastWord.y - 14)}%` }}
            aria-live="polite"
          >
            {lastWord.name}
          </span>
        ) : null}
      </div>
    </div>
  );
}
