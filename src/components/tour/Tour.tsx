"use client";

import { useEffect, useRef } from "react";
import type { FaceStyle, TourCopy, TourHandle } from "@/scene";
import { DEFAULT_PALETTE, paletteById, type Palette } from "@/scene/palette";
import type { DeckDesign } from "@/scene/deckLayouts";
import styles from "./Tour.module.css";

interface TourProps {
  copy: TourCopy;
  faceUrl: string;
  /** Rigged robot model; the scene falls back to its built-in robot without it. */
  modelUrl?: string;
  /** Car model; the scene falls back to its built-in car without it. */
  carModelUrl?: string;
  /** What the robot's screen shows once booted. */
  faceStyle?: FaceStyle;
  /** Scene colours (the default palette without it); a change rebuilds the tour. */
  palette?: Palette;
}

const DECK_DESIGN: DeckDesign = "drum";
const DEFAULT = paletteById(DEFAULT_PALETTE);

/**
 * Mounts the 3D robot tour after hydration. The scene code (three.js, GSAP,
 * Lenis) is loaded lazily, so the page's HTML and text never wait for it. If
 * the scene can't start, the page switches to its plain layout. A language
 * change updates the running tour instead of restarting it.
 */
export function Tour({
  copy,
  faceUrl,
  modelUrl,
  carModelUrl,
  faceStyle,
  palette = DEFAULT,
}: TourProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const spaceRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<TourHandle | null>(null);
  const copyRef = useRef(copy);
  /** Where the page was when a running tour was torn down to be rebuilt. */
  const rebuildScroll = useRef<number | null>(null);

  useEffect(() => {
    copyRef.current = copy;
    handleRef.current?.setCopy(copy);
  }, [copy]);

  useEffect(() => {
    const container = stageRef.current;
    const bubble = bubbleRef.current;
    const space = spaceRef.current;
    if (!container || !bubble || !space) return;
    if (document.documentElement.dataset.tour !== "on") return;

    let cancelled = false;
    import("@/scene")
      .then(async ({ createTour }) => {
        if (cancelled) return;
        const startCopy = copyRef.current;
        const handle = await createTour({
          container,
          bubble,
          space,
          copy: startCopy,
          faceUrl,
          modelUrl,
          carModelUrl,
          faceStyle,
          deckDesign: DECK_DESIGN,
          palette,
        });
        // Unmounted while the model loaded: tear the new tour straight down.
        if (cancelled) {
          handle.destroy();
          return;
        }
        handleRef.current = handle;
        // The language changed while the model loaded.
        if (copyRef.current !== startCopy) handle.setCopy(copyRef.current);
        // Rebuilt (e.g. new colours): tearing down the pins moved the page, so put it back.
        const y = rebuildScroll.current;
        rebuildScroll.current = null;
        if (y !== null) requestAnimationFrame(() => window.scrollTo(0, y));
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        console.error("Robot tour could not start; showing the plain page.", error);
        document.documentElement.dataset.tour = "off";
      });

    return () => {
      cancelled = true;
      if (handleRef.current) rebuildScroll.current = window.scrollY;
      handleRef.current?.destroy();
      handleRef.current = null;
    };
  }, [faceUrl, modelUrl, carModelUrl, faceStyle, palette]);

  return (
    <>
      <div ref={spaceRef} className={styles.space} aria-hidden="true" />
      <div ref={stageRef} className={styles.stage} aria-hidden="true" />
      <div className={styles.overlay} aria-hidden="true">
        <div ref={bubbleRef} className={styles.bubble}>
          <span data-tour-bubble-text />
        </div>
      </div>
    </>
  );
}
