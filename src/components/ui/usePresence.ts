"use client";

import { useEffect, useState, type AnimationEvent, type TransitionEvent } from "react";

/** The longest exit (popup-out, the collapse) plus a margin, in ms. */
const EXIT_MS = 250;

/**
 * Keeps something mounted after `open` turns false so it can animate out:
 * `mounted` stays true while `closing`, until its own exit animation or
 * transition ends (or EXIT_MS passes, in case none runs).
 */
export function usePresence(open: boolean) {
  const [mounted, setMounted] = useState(open);
  // Mount straight away on open, during render (no extra frame).
  if (open && !mounted) setMounted(true);
  const closing = mounted && !open;

  useEffect(() => {
    if (!closing) return;
    const timer = window.setTimeout(() => setMounted(false), EXIT_MS);
    return () => window.clearTimeout(timer);
  }, [closing]);

  const onExitEnd = (event: AnimationEvent | TransitionEvent) => {
    if (closing && event.target === event.currentTarget) setMounted(false);
  };
  return { mounted, closing, onAnimationEnd: onExitEnd, onTransitionEnd: onExitEnd };
}
