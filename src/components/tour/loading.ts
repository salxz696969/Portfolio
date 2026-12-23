"use client";

import { useSyncExternalStore } from "react";

/**
 * How far the robot tour has loaded, shared between `Tour` (which loads it)
 * and `RobotLoader` (which shows it in the hero). While it loads, the page is
 * locked at the first screen (`html[data-tour-loading]`, set by the boot script
 * in `site/Document.tsx`) until the scenes are ready to render.
 */
export interface TourLoading {
  /** three.js and the scene code have arrived. */
  engine: boolean;
  /** Share of the 3D models downloaded, 0 to 1; null while the size is unknown. */
  models: number | null;
  /** The scene is built and the robot is flying in. */
  ready: boolean;
  /** The robot is in, or isn't coming: pictures further down the page can load. */
  settled: boolean;
}

const INITIAL: TourLoading = { engine: false, models: null, ready: false, settled: false };

let state = INITIAL;
const listeners = new Set<() => void>();

export function setTourLoading(next: Partial<TourLoading>) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

/** Lets the page scroll once the tour is ready. */
export function unlockScroll() {
  delete document.documentElement.dataset.tourLoading;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useTourLoading(): TourLoading {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => INITIAL,
  );
}

/** Overall progress, 0 to 1: the engine is a tenth, the models most of the rest. */
export function loadingProgress({ engine, models, ready }: Omit<TourLoading, "settled">): number {
  if (ready) return 1;
  return (engine ? 0.1 : 0.03) + 0.82 * (models ?? 0);
}
