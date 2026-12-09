"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { House, RotateCcw, Target } from "lucide-react";
import { ConfettiRain } from "@/components/burst";
import { Mascot } from "@/components/mascot";

type CelebrationProps = {
  title: string;
  message: string;
  seed: number;
  onReplay: () => void;
  replayLabel: string;
  onPlayGame?: () => void;
};

/** Big "you did it!" moment at the end of a topic or after a game streak. */
export function Celebration({ title, message, seed, onReplay, replayLabel, onPlayGame }: CelebrationProps) {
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
          {onPlayGame ? (
            <button type="button" ref={primaryRef} className="chunky-button chunky-button--pink" onClick={onPlayGame}>
              <Target aria-hidden="true" /> Chơi tìm hình
            </button>
          ) : null}
          <button
            type="button"
            ref={onPlayGame ? undefined : primaryRef}
            className="chunky-button chunky-button--green"
            onClick={onReplay}
          >
            <RotateCcw aria-hidden="true" /> {replayLabel}
          </button>
          <Link href="/" className="chunky-button chunky-button--blue">
            <House aria-hidden="true" /> Về nhà
          </Link>
        </div>
      </div>
    </div>
  );
}
