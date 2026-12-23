"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";
import type { FaceStyle, TourCopy, TourHandle } from "@/scene";
import { DEFAULT_PALETTE, mixHex, paletteById, type Palette } from "@/scene/palette";
import { currentAccent, currentCustomAccent, currentTheme, subscribeTheme } from "@/lib/theme";
import { refreshPageEdge, setSceneEdge } from "@/lib/pageEdge";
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

/** Renders nothing: it puts a preload for the scene's code in the page's HTML (`engine.ts`). */
const EnginePreload = dynamic(() => import("./engine"), { loading: () => null });

/**
 * The robot's speech bubble: a pill on the accent glass, blurred once shown
 * with a mouse. Touch screens skip the blur: the bubble moves every frame and
 * re-blurring the scene behind it costs phones far more than the faint frost
 * shows through the nearly solid fill.
 */
const BUBBLE =
  "absolute top-0 left-0 max-w-[min(300px,100vw_-_24px)] rounded-[1.4em] bg-(--glass-accent-fill) px-[17px] py-[9px] text-[0.92rem] leading-[1.4] font-medium text-button-ink opacity-0 shadow-(--glass-accent-shadow) transition-opacity duration-250 will-change-[transform,opacity] wrap-anywhere data-visible:opacity-100 pointer-fine:data-visible:cap-blur km:leading-[1.8]";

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
  const tintBackground = (neutral: string) => mixHex(neutral, accent, 0.03);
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
      // Safari's bars and the page's edges take the new background, tour or not.
      refreshPageEdge();
      const handle = handleRef.current;
      if (!handle) return;
      const selected = currentAccent();
      const color = selected === "custom" ? currentCustomAccent() ?? selected : selected;
      if (color !== accent) {
        accent = color;
        handle.setAccent(scenePaletteFromPage());
      }
      handle.setTheme(theme);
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
      setTourLoading({ settled: true });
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
    Promise.all([import("./engine"), heroShown])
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
          // Safari's bars fade into the map's sky with the drive.
          onSky: (fog, presence) => setSceneEdge(`#${fog.toString(16).padStart(6, "0")}`, presence),
        });
        // Unmounted while the model loaded: tear the new tour straight down.
        if (cancelled) {
          handle.destroy();
          return;
        }
        handleRef.current = handle;
        handle.setTheme(currentTheme());
        setTourLoading({ models: 1, ready: true, settled: true });
        unlockScroll();
        // The language changed while the model loaded.
        if (copyRef.current !== startCopy) handle.setCopy(copyRef.current);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        // The page stays locked on its first screen: no robot, no scrolling.
        console.error("Robot tour could not start; the page stays on its first screen.", error);
        document.documentElement.dataset.tour = "off";
        setTourLoading({ settled: true });
      });

    return () => {
      cancelled = true;
      document.removeEventListener("click", holdLinks, true);
      handleRef.current?.destroy();
      handleRef.current = null;
      setSceneEdge("#000000", 0);
    };
  }, [faceUrl, modelUrl, carModelUrl, faceStyle]);

  return (
    <>
      <EnginePreload />
      <div ref={spaceRef} className={styles.space} aria-hidden="true" />
      <div ref={stageRef} className="pointer-events-none fixed inset-0 h-lvh z-(--z-stage) [&_canvas]:block [&_canvas]:size-full" aria-hidden="true" />
      <div className="pointer-events-none fixed inset-0 z-(--z-overlay)" aria-hidden="true">
        {/* The tour places the speech bubble beside the robot's head. */}
        <div ref={bubbleRef} className={BUBBLE}>
          <span data-tour-bubble-text />
        </div>
      </div>
    </>
  );
}
