"use client";

import { SoundToggle } from "@/components/sound-toggle";
import { StarBadge } from "@/components/star-badge";
import { useSoundPreference } from "@/hooks/use-sound-preference";

export function HomeHeaderActions() {
  const { soundEnabled, toggleSound } = useSoundPreference();

  return (
    <div className="header-actions">
      <StarBadge />
      <SoundToggle soundEnabled={soundEnabled} onToggle={toggleSound} />
    </div>
  );
}
