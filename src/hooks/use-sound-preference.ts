"use client";

import { useCallback } from "react";
import { useStoredBoolean } from "@/lib/local-store";

const STORAGE_KEY = "sound-enabled";

export function useSoundPreference() {
  const [soundEnabled, setSoundEnabled] = useStoredBoolean(STORAGE_KEY, true);

  const toggleSound = useCallback(() => {
    setSoundEnabled(!soundEnabled);
  }, [setSoundEnabled, soundEnabled]);

  return {
    soundEnabled,
    toggleSound,
    setSoundEnabled,
  };
}

const AUTO_SPEAK_KEY = "auto-speak";

/** Read each new word aloud as soon as its card appears (on by default). */
export function useAutoSpeakPreference() {
  const [autoSpeak, setAutoSpeak] = useStoredBoolean(AUTO_SPEAK_KEY, true);

  return { autoSpeak, setAutoSpeak };
}

const MUSIC_KEY = "music-enabled";

/** Optional quiet background music; off by default, and the main sound switch silences it too. */
export function useMusicPreference() {
  const [musicEnabled, setMusicEnabled] = useStoredBoolean(MUSIC_KEY, false);

  return { musicEnabled, setMusicEnabled };
}
