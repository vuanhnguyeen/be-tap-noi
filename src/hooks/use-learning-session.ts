"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useStoredString } from "@/lib/local-store";
import type { LearningItem, LearningMode } from "@/types/learning";
import {
  createRandomSession,
  getCurrentIndex,
  getSequentialNext,
  getSequentialPrevious,
  nextRandom,
  previousRandom,
  type RandomSessionState,
} from "@/lib/learning-session";

const STORAGE_KEY = "learning-mode";

type UseLearningSessionResult = {
  currentItem: LearningItem;
  currentIndex: number;
  progressLabel: string;
  mode: LearningMode;
  next: () => void;
  previous: () => void;
  setMode: (mode: LearningMode) => void;
  restart: () => void;
};

export function useLearningSession(items: LearningItem[], topicKey?: string): UseLearningSessionResult {
  const [storedMode, setStoredMode] = useStoredString(STORAGE_KEY, "sequential");
  const [savedItemId, setSavedItemId] = useStoredString(`learning-position:${topicKey ?? "unused"}`, "");
  const mode: LearningMode = storedMode === "random" ? "random" : "sequential";
  const [sequentialIndex, setSequentialIndex] = useState(0);
  const [randomState, setRandomState] = useState<RandomSessionState>(() => createRandomSession(items.length, 0));
  const [restored, setRestored] = useState(false);
  const didRestore = useRef(false);

  useEffect(() => {
    if (didRestore.current) return;
    didRestore.current = true;
    const savedIndex = topicKey ? items.findIndex((item) => item.id === savedItemId) : -1;
    if (savedIndex >= 0) {
      setSequentialIndex(savedIndex);
      setRandomState(createRandomSession(items.length, savedIndex));
    }
    setRestored(true);
  }, [items, savedItemId, topicKey]);

  const currentIndex = useMemo(() => {
    return getCurrentIndex(mode, sequentialIndex, randomState);
  }, [mode, sequentialIndex, randomState]);

  const currentItem = items[currentIndex] ?? items[0];

  useEffect(() => {
    if (!restored || !topicKey || !currentItem || savedItemId === currentItem.id) return;
    setSavedItemId(currentItem.id);
  }, [currentItem, restored, savedItemId, setSavedItemId, topicKey]);

  const setMode = (nextMode: LearningMode) => {
    setStoredMode(nextMode);

    if (nextMode === "random") {
      setRandomState(createRandomSession(items.length, currentIndex));
    }
  };

  const next = () => {
    if (mode === "sequential") {
      setSequentialIndex((prev) => getSequentialNext(items.length, prev));
      return;
    }

    setRandomState((prev) => nextRandom(items.length, currentIndex, prev));
  };

  const previous = () => {
    if (mode === "sequential") {
      setSequentialIndex((prev) => getSequentialPrevious(items.length, prev));
      return;
    }

    setRandomState((prev) => previousRandom(prev));
  };

  const restart = () => {
    setSequentialIndex(0);
    setRandomState(createRandomSession(items.length, 0));
  };

  const progressLabel = `${currentIndex + 1} / ${items.length}`;

  return {
    currentItem,
    currentIndex,
    progressLabel,
    mode,
    next,
    previous,
    setMode,
    restart,
  };
}
