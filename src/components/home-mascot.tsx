"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Burst } from "@/components/burst";
import { Mascot } from "@/components/mascot";
import { useSoundPreference } from "@/hooks/use-sound-preference";
import { useStoredString } from "@/lib/local-store";
import { sfx } from "@/lib/sfx";

const GREETINGS = [
  "Chào Ken! Hôm nay mình học gì nào?",
  "Ken chọn một hình thật xinh nhé!",
  "Ken giỏi quá! Chơi tiếp nào!",
  "Hihi, Bông nhột quá!",
];

/** The chick on the home screen: every tap makes it hop, sparkle and say something new. */
export function HomeMascot() {
  const { soundEnabled } = useSoundPreference();
  const [lastTopic] = useStoredString("last-topic", "gia-dinh");
  const [taps, setTaps] = useState(0);

  return (
    <div className="hero">
      <button
        type="button"
        className="hero-mascot"
        data-hop={taps % 2}
        aria-label="Chạm vào bạn gà Bông"
        onClick={() => {
          if (soundEnabled) {
            sfx.pop();
          }
          setTaps((value) => value + 1);
        }}
      >
        <Mascot mood={taps > 0 ? "happy" : "talking"} key={taps} />
        <Burst burstKey={taps} count={12} spread={95} />
      </button>
      <div className="hero-bubble">
        <p key={taps} aria-live="polite">{GREETINGS[taps % GREETINGS.length]}</p>
        <Link href={`/hoc/${lastTopic}`} className="hero-start">
          Chơi tiếp <ArrowRight aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
