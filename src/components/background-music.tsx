"use client";

import { useEffect } from "react";
import { useMusicPreference, useSoundPreference } from "@/hooks/use-sound-preference";
import { getMusicPlayer, VOICE_EVENT } from "@/lib/background-music";

/**
 * Mounted once in the root layout, so the music keeps playing while the child moves
 * between pages. It starts on the first tap (browsers block audio before that).
 */
export function BackgroundMusic() {
  const { soundEnabled } = useSoundPreference();
  const { musicEnabled } = useMusicPreference();

  useEffect(() => {
    getMusicPlayer()?.setWanted(soundEnabled && musicEnabled);
  }, [musicEnabled, soundEnabled]);

  useEffect(() => {
    const player = getMusicPlayer();

    if (!player) {
      return;
    }

    const unlock = () => {
      player.unlock();
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
    const onVisibility = () => player.setHidden(document.visibilityState === "hidden");
    const onVoice = (event: Event) => player.setDucked(Boolean((event as CustomEvent<boolean>).detail));

    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener(VOICE_EVENT, onVoice);

    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener(VOICE_EVENT, onVoice);
    };
  }, []);

  return null;
}
