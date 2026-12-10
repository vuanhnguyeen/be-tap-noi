"use client";

import { useEffect } from "react";

/**
 * Stops accidental zooming when small hands press the screen with several fingers.
 * iOS Safari ignores `user-scalable=no`, so its own pinch "gesture" events are blocked here too.
 */
export function NoZoomGuard() {
  useEffect(() => {
    const block = (event: Event) => event.preventDefault();

    // Two or more fingers moving = pinch: cancel it (one finger still scrolls and swipes).
    const blockMultiTouch = (event: TouchEvent) => {
      if (event.touches.length > 1) {
        event.preventDefault();
      }
    };

    // Trackpad pinch / Ctrl + scroll on laptops.
    const blockCtrlWheel = (event: WheelEvent) => {
      if (event.ctrlKey) {
        event.preventDefault();
      }
    };

    const options: AddEventListenerOptions = { passive: false };
    document.addEventListener("gesturestart", block, options);
    document.addEventListener("gesturechange", block, options);
    document.addEventListener("gestureend", block, options);
    document.addEventListener("touchmove", blockMultiTouch, options);
    window.addEventListener("wheel", blockCtrlWheel, options);

    return () => {
      document.removeEventListener("gesturestart", block);
      document.removeEventListener("gesturechange", block);
      document.removeEventListener("gestureend", block);
      document.removeEventListener("touchmove", blockMultiTouch);
      window.removeEventListener("wheel", blockCtrlWheel);
    };
  }, []);

  return null;
}
