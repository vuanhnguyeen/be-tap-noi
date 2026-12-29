"use client";

import { useEffect } from "react";
import { useStoredBoolean } from "@/lib/local-store";

const STORAGE_KEY = "reduced-motion";

export function useReducedMotionPreference() {
  const [reducedMotion, setReducedMotion] = useStoredBoolean(STORAGE_KEY, false);

  useEffect(() => {
    document.documentElement.dataset.reducedMotion = String(reducedMotion);
  }, [reducedMotion]);

  return { reducedMotion, setReducedMotion };
}
