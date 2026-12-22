"use client";

import { useEffect } from "react";

/** Half a blink: how long the terminal cursors stay on, then off. */
const HALF_MS = 550;

/**
 * Blinks the page's terminal cursors (the wordmark's, the projects' `cd`
 * prompts) by setting `html[data-cursor-off]` half the time. Not a CSS
 * animation: even a two-step one kept the page producing 60 frames a second
 * for good, twice what the scene needs once the page is still.
 */
export function CursorBlink() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = document.documentElement;
    const timer = window.setInterval(() => root.toggleAttribute("data-cursor-off"), HALF_MS);
    return () => {
      window.clearInterval(timer);
      root.removeAttribute("data-cursor-off");
    };
  }, []);
  return null;
}
