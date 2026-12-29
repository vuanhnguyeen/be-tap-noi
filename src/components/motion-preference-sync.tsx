"use client";

import { useReducedMotionPreference } from "@/hooks/use-reduced-motion-preference";

/** Applies the parent's saved motion setting across every route. */
export function MotionPreferenceSync() {
  useReducedMotionPreference();
  return null;
}
