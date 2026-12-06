"use client";

import { useEffect, useRef } from "react";
import type { FaceStyle, TourCopy, TourHandle } from "@/scene";
import { DEFAULT_PALETTE, mixHex, paletteById, type Palette } from "@/scene/palette";
import { currentAccent, currentCustomAccent, currentDevLightGray, currentTheme, subscribeTheme } from "@/lib/theme";
import type { DeckDesign } from "@/scene/deckLayouts";
import { setTourLoading, unlockScroll } from "./loading";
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
}

const DECK_DESIGN: DeckDesign = "drum";

/**
 * The default palette in the visitor's accent colour: the robot's colours from
 * globals.css (html[data-accent]), read as the scene is built and again
 * whenever the visitor picks another accent.
 */
function scenePaletteFromPage(): Palette {
  const base = paletteById(DEFAULT_PALETTE);
  const css = getComputedStyle(document.documentElement);
  const pick = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
  const accent = pick("--robot-accent", base.accent);
  // Use the same dark shades and accent weight as globals.css.
  const tintBackground = (neutral: string) => mixHex(neutral, accent, 0.02);
  return {
    ...base,
    accent,
    accentDim: pick("--robot-accent-dim", base.accentDim),
    tint: pick("--robot-tint", base.tint),
    bg: tintBackground("#090909"),
    bgDeep: tintBackground("#050505"),
    bgRaise: tintBackground("#101010"),
  };
}

/**
 * Mounts the 3D robot tour after hydration. The scene code (three.js, GSAP,
 * Lenis) is loaded lazily, so the page's HTML and text never wait for it. If
 * the scene can't start, the page switches to its plain layout. A language
 * change updates the running tour instead of restarting it.
 */
export function Tour({ copy, faceUrl, modelUrl, carModelUrl, faceStyle }: TourProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const spaceRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<TourHandle | null>(null);
  const copyRef = useRef(copy);

  useEffect(() => {
    copyRef.current = copy;
    handleRef.current?.setCopy(copy);
  }, [copy]);

  // Light or dark mode: the running scene's fog and lighting follow the page,
  // and a new accent recolours the robot, the drum and the fog at once.
  useEffect(() => {
    let accent = "";
    return subscribeTheme((theme) => {
      const handle = handleRef.current;
      if (!handle) return;
      const selected = currentAccent();
      const color = selected === "custom" ? currentCustomAccent() ?? selected : selected;
      if (color !== accent) {
        accent = color;
        handle.setAccent(scenePaletteFromPage());
      }
      handle.setTheme(theme, currentDevLightGray());
    });
  }, []);

  useEffect(() => {
    const container = stageRef.current;
    const bubble = bubbleRef.current;
    const space = spaceRef.current;
    if (!container || !bubble || !space) return;

    // While the page is locked at the first screen, in-page links wait too.
    const holdLinks = (event: MouseEvent) => {
      if (!("tourLoading" in document.documentElement.dataset)) return;
      const link = (event.target as Element | null)?.closest?.('a[href^="#"]');
      if (link) event.preventDefault();
    };
    document.addEventListener("click", holdLinks, true);

    // No robot, no scrolling: without WebGL the page stays on its first
    // screen (for now there is no version of the page without the robot).
    if (document.documentElement.dataset.tour !== "on") {
      return () => document.removeEventListener("click", holdLinks, true);
    }

    // Dev only: `?loader` shows the loading screen with made-up progress.
    if (process.env.NODE_ENV !== "production" && new URLSearchParams(location.search).has("loader")) {
      const timers = [
        setTimeout(() => setTourLoading({ engine: true, models: 0 }), 900),
        ...Array.from({ length: 20 }, (_, i) =>
          setTimeout(() => setTourLoading({ models: (i + 1) / 20 }), 1400 + i * 350),
        ),
      ];
      return () => {
        timers.forEach(clearTimeout);
        document.removeEventListener("click", holdLinks, true);
      };
    }

    let cancelled = false;
    // The hero's title is the page's largest paint and fades in (data-reveal).
    // Building the scene holds the main thread for a long while on slow
    // phones, which kept the title invisible until the robot was built, so
    // the scene's code downloads at once but the build waits for the fade
    // (at most 1.2s).
    const heroShown = new Promise<void>((resolve) => {
      const title = document.getElementById("hero-title");
      if (!title || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return resolve();
      title.addEventListener("animationend", () => resolve(), { once: true });
      setTimeout(resolve, 1200);
    });
    Promise.all([import("@/scene"), heroShown])
      .then(async ([{ createTour }]) => {
        if (cancelled) return;
        setTourLoading({ engine: true });
        const startCopy = copyRef.current;
        const handle = await createTour({
          onModelProgress: (models) => setTourLoading({ models }),
          container,
          bubble,
          space,
          copy: startCopy,
          faceUrl,
          modelUrl,
          carModelUrl,
          faceStyle,
          deckDesign: DECK_DESIGN,
          palette: scenePaletteFromPage(),
        });
        // Unmounted while the model loaded: tear the new tour straight down.
        if (cancelled) {
          handle.destroy();
          return;
        }
        handleRef.current = handle;
        handle.setTheme(currentTheme(), currentDevLightGray());
        setTourLoading({ models: 1, ready: true });
        unlockScroll();
        // The language changed while the model loaded.
        if (copyRef.current !== startCopy) handle.setCopy(copyRef.current);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        // The page stays locked on its first screen: no robot, no scrolling.
        console.error("Robot tour could not start; the page stays on its first screen.", error);
        document.documentElement.dataset.tour = "off";
      });

    return () => {
      cancelled = true;
      document.removeEventListener("click", holdLinks, true);
      handleRef.current?.destroy();
      handleRef.current = null;
    };
  }, [faceUrl, modelUrl, carModelUrl, faceStyle]);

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
