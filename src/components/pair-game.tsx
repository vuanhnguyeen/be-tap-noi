"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { Burst } from "@/components/burst";
import { LearningImage } from "@/components/learning-image";
import type { TapGameProps } from "@/hooks/use-tap-game";
import type { LearningItem } from "@/types/learning";
import { sfx } from "@/lib/sfx";

const PAIRS_PER_BOARD = 3;

type Card = { id: string; item: LearningItem; pair: number };

function shuffled<T>(values: T[]): T[] {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [result[index], result[swap]] = [result[swap], result[index]];
  }
  return result;
}

function makeCards(items: LearningItem[]): Card[] {
  const chosen = shuffled(items).slice(0, PAIRS_PER_BOARD);
  return shuffled(chosen.flatMap((item, pair) => [
    { id: `${item.id}-a`, item, pair },
    { id: `${item.id}-b`, item, pair },
  ]));
}

/** Three big picture pairs per board: tap two cards and watch a match cuddle together. */
export function PairGame({ items, soundEnabled, play, stop, onCorrect, onGoal, paused = false }: TapGameProps) {
  const [cards, setCards] = useState<Card[]>([]);
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [mistake, setMistake] = useState<number[]>([]);
  const [round, setRound] = useState(0);

  useEffect(() => {
    setCards(makeCards(items));
  }, [items]);

  useEffect(() => {
    if (mistake.length !== 2) return;
    const timer = window.setTimeout(() => {
      setOpen([]);
      setMistake([]);
    }, 950);
    return () => window.clearTimeout(timer);
  }, [mistake]);

  const choose = (index: number) => {
    if (paused || open.includes(index) || matched.includes(cards[index]?.pair) || mistake.length) return;
    const nextOpen = [...open, index];
    setOpen(nextOpen);
    if (soundEnabled) sfx.pop();
    if (nextOpen.length < 2) return;

    const first = cards[nextOpen[0]];
    const second = cards[nextOpen[1]];
    if (first.pair === second.pair) {
      const nextMatched = [...matched, first.pair];
      setMatched(nextMatched);
      setOpen([]);
      stop();
      if (soundEnabled) {
        sfx.yay();
        window.setTimeout(() => void play(first.item), 260);
      }
      onCorrect(first.item);
      if (nextMatched.length === PAIRS_PER_BOARD) {
        window.setTimeout(() => {
          setCards(makeCards(items));
          setMatched([]);
          setRound((value) => value + 1);
          onGoal();
        }, 900);
      }
    } else {
      setMistake(nextOpen);
      if (soundEnabled) sfx.pop();
    }
  };

  if (cards.length < PAIRS_PER_BOARD * 2) {
    return <div className="pairs pairs--loading" aria-hidden="true" />;
  }

  return (
    <div className="pairs" data-round={round}>
      <div className="pairs-intro" aria-live="polite">
        <span className="pairs-mascot" aria-hidden="true">🐻</span>
        <p>{matched.length === PAIRS_PER_BOARD ? "Tuyệt quá! Chơi ván mới nhé!" : "Tìm hai hình giống nhau nhé!"}</p>
      </div>
      <div className="pairs-board" key={round}>
        {cards.map((card, index) => {
          const isOpen = open.includes(index) || matched.includes(card.pair);
          const isWrong = mistake.includes(index);
          return (
            <button
              key={card.id}
              type="button"
              className="pairs-card"
              style={{ "--n": index } as CSSProperties}
              data-open={isOpen}
              data-matched={matched.includes(card.pair)}
              data-wrong={isWrong}
              aria-label={isOpen ? card.item.name : "Thẻ úp, chạm để lật"}
              aria-pressed={isOpen}
              onClick={() => choose(index)}
              disabled={paused || matched.includes(card.pair)}
            >
              <span className="pairs-card-inner">
                <span className="pairs-card-back" aria-hidden="true">✦</span>
                <span className="pairs-card-front"><LearningImage item={card.item} size="tile" /></span>
              </span>
              {matched.includes(card.pair) ? <Burst burstKey={round * 20 + card.pair} count={12} spread={90} /> : null}
            </button>
          );
        })}
      </div>
      <div className="pairs-progress" aria-label={`Đã tìm ${matched.length} trên ${PAIRS_PER_BOARD} cặp`}>
        {Array.from({ length: PAIRS_PER_BOARD }, (_, index) => (
          <span key={index} data-on={index < matched.length} aria-hidden="true">{index < matched.length ? "💛" : "🤍"}</span>
        ))}
      </div>
    </div>
  );
}
