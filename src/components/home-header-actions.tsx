"use client";

import Link from "next/link";
import { Sticker } from "lucide-react";
import { SoundToggle } from "@/components/sound-toggle";
import { StarBadge } from "@/components/star-badge";
import { useStickerProgress } from "@/hooks/use-album";
import { useSoundPreference } from "@/hooks/use-sound-preference";

export function HomeHeaderActions() {
  const { soundEnabled, toggleSound } = useSoundPreference();
  const { hasNew } = useStickerProgress();

  return (
    <div className="header-actions">
      <StarBadge />
      <Link href="/album" className="round-button album-button" aria-label={hasNew ? "Album sticker (có sticker mới)" : "Album sticker"} data-new={hasNew}>
        <Sticker aria-hidden="true" />
      </Link>
      <SoundToggle soundEnabled={soundEnabled} onToggle={toggleSound} />
    </div>
  );
}
