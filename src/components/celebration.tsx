"use client";

import { useEffect, useRef, type ComponentType } from "react";
import Link from "next/link";
import { House, RotateCcw } from "lucide-react";
import { ConfettiRain } from "@/components/burst";
import { Mascot } from "@/components/mascot";

export type CelebrationGame = {
  key: string;
  label: string;
  icon: ComponentType<{ "aria-hidden"?: boolean | "true" }>;
  /** Colour class suffix, e.g. "pink" → .game-chip--pink */
  color: string;
  onPlay: () => void;
};

type CelebrationProps = {
  title: string;
  message: string;
  seed: number;
  onReplay: () => void;
  replayLabel: string;
  /** Other games to jump to, shown as a row of big chips. */
  games?: CelebrationGame[];
};

/** Big "you did it!" moment at the end of a topic or after a game streak. */
export function Celebration({ title, message, seed, onReplay, replayLabel, games = [] }: CelebrationProps) {
  const primaryRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    primaryRef.current?.focus();
  }, []);

  return (
    <div className="celebrate" role="dialog" aria-modal="true" aria-labelledby="celebrate-title">
      <ConfettiRain seed={seed} />
      <div className="celebrate-card">
        <div className="celebrate-medal" aria-hidden="true">
          <span className="celebrate-rays" />
          <Mascot mood="happy" className="celebrate-mascot" />
        </div>
        <h2 id="celebrate-title">{title}</h2>
        <p>{message}</p>
        <div className="celebrate-actions">
          <button type="button" ref={primaryRef} className="chunky-button chunky-button--green" onClick={onReplay}>
            <RotateCcw aria-hidden="true" /> {replayLabel}
          </button>
          {games.length ? (
            <div className="celebrate-games" data-count={games.length}>
              {games.map(({ key, label, icon: Icon, color, onPlay }) => (
                <button key={key} type="button" className={`game-chip game-chip--${color}`} onClick={onPlay}>
                  <Icon aria-hidden="true" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          ) : null}
          <Link href="/" className="chunky-button chunky-button--soft">
            <House aria-hidden="true" /> Về nhà
          </Link>
        </div>
      </div>
    </div>
  );
}
