"use client";

import { Music } from "lucide-react";
import { useMusicPreference } from "@/hooks/use-sound-preference";

/** Checkbox for the parents' panels. */
export function MusicSwitch() {
  const { musicEnabled, setMusicEnabled } = useMusicPreference();

  return (
    <label className="parent-switch">
      <input type="checkbox" checked={musicEnabled} onChange={(event) => setMusicEnabled(event.target.checked)} />
      <span>Nhạc nền nhẹ</span>
    </label>
  );
}

/** Small pill on the home screen. */
export function MusicPill() {
  const { musicEnabled, setMusicEnabled } = useMusicPreference();

  return (
    <button
      type="button"
      className="music-pill"
      aria-pressed={musicEnabled}
      onClick={() => setMusicEnabled(!musicEnabled)}
    >
      <Music aria-hidden="true" /> Nhạc nền: {musicEnabled ? "Bật" : "Tắt"}
    </button>
  );
}
