"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { House, Play } from "lucide-react";
import { Mascot } from "@/components/mascot";

type LearningBreakProps = { onContinue: () => void };

/** A quiet pause after a small set of new words; the child chooses when to continue. */
export function LearningBreak({ onContinue }: LearningBreakProps) {
  const continueRef = useRef<HTMLButtonElement>(null);
  useEffect(() => continueRef.current?.focus(), []);

  return (
    <div className="learning-break" role="dialog" aria-modal="true" aria-labelledby="learning-break-title">
      <div className="learning-break-card">
        <Mascot mood="happy" className="learning-break-mascot" />
        <h2 id="learning-break-title">Nghỉ một chút nhé?</h2>
        <p>Ken học giỏi lắm rồi. Mình có thể chơi tiếp khi sẵn sàng.</p>
        <div className="learning-break-actions">
          <button type="button" ref={continueRef} className="chunky-button chunky-button--green" onClick={onContinue}>
            <Play aria-hidden="true" fill="currentColor" /> Học tiếp
          </button>
          <Link href="/" className="chunky-button chunky-button--soft">
            <House aria-hidden="true" /> Về nhà
          </Link>
        </div>
      </div>
    </div>
  );
}
