"use client";

import { Volume2, VolumeX } from "lucide-react";

type SoundToggleProps = {
  soundEnabled: boolean;
  onToggle: () => void;
};

export function SoundToggle({ soundEnabled, onToggle }: SoundToggleProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={soundEnabled ? "Tắt âm thanh" : "Bật âm thanh"}
      aria-pressed={soundEnabled}
      className="round-button sound-toggle"
    >
      {soundEnabled ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
    </button>
  );
}
