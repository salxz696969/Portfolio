"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { FaceStyle } from "@/content/robotFace";
import type { TourCopy, TourHandle } from "@/scene";
import { DEFAULT_PALETTE, isPaletteId, paletteById, paletteCss, type PaletteId } from "@/scene/palette";
import { isDeckDesign, type DeckDesign } from "@/scene/deckLayouts";
import { DesignPicker } from "./DesignPicker";
import styles from "./Tour.module.css";

interface TourProps {
  copy: TourCopy;
  faceStyle: FaceStyle;
  faceToggleLabel: string;
  onFaceToggle: () => void;
  /** Rigged robot model; the scene falls back to its built-in robot without it. */
  modelUrl?: string;
  /** Car model; the scene falls back to its built-in car without it. */
  carModelUrl?: string;
}

/** The design picker (robot animations, colour palettes) only exists on the dev server. */
const PICKER = process.env.NODE_ENV === "development";
const DEFAULT_DECK_DESIGN: DeckDesign = "drum";
const DECK_DESIGN_KEY = "design-deck";
const PALETTE_KEY = "design-palette";

const noSubscribe = () => () => undefined;

/** A saved picker choice, read on the client only (the server renders the defaults). */
function saved<T>(key: string, valid: (value: unknown) => value is T, fallback: T): T {
  if (!PICKER || typeof window === "undefined") return fallback;
  const value = window.localStorage.getItem(key);
  return valid(value) ? value : fallback;
}

/**
 * Mounts the 3D robot tour after hydration. The scene code (three.js, GSAP,
 * Lenis) is loaded lazily, so the page's HTML and text never wait for it. If
 * the scene can't start, the page switches to its plain layout. A language
 * change updates the running tour instead of restarting it.
 */
export function Tour({
  copy,
  faceStyle,
  faceToggleLabel,
  onFaceToggle,
  modelUrl,
  carModelUrl,
}: TourProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const spaceRef = useRef<HTMLDivElement>(null);
  const faceButtonRef = useRef<HTMLButtonElement>(null);
  const handleRef = useRef<TourHandle | null>(null);
  const copyRef = useRef(copy);
  const faceStyleRef = useRef(faceStyle);
  const restoreScrollRef = useRef<number | null>(null);
  const [deckDesign, setDeckDesign] = useState(() =>
    saved(DECK_DESIGN_KEY, isDeckDesign, DEFAULT_DECK_DESIGN),
  );
  const deckDesignRef = useRef(deckDesign);
  const [paletteId, setPaletteId] = useState<PaletteId>(() =>
    saved(PALETTE_KEY, isPaletteId, DEFAULT_PALETTE),
  );
  // False while hydrating (the server has no picker), true after.
  const mounted = useSyncExternalStore(noSubscribe, () => true, () => false);

  useEffect(() => {
    faceStyleRef.current = faceStyle;
    handleRef.current?.setFaceStyle(faceStyle);
  }, [faceStyle]);

  useEffect(() => {
    copyRef.current = copy;
    handleRef.current?.setCopy(copy);
  }, [copy]);

  useEffect(() => {
    deckDesignRef.current = deckDesign;
    handleRef.current?.setDeckDesign(deckDesign);
    if (PICKER) window.localStorage.setItem(DECK_DESIGN_KEY, deckDesign);
  }, [deckDesign]);

  // Picker only: the page's colours follow the chosen palette.
  useEffect(() => {
    if (!PICKER) return;
    window.localStorage.setItem(PALETTE_KEY, paletteId);
    const style = document.documentElement.style;
    const vars = paletteCss(paletteById(paletteId));
    for (const [name, value] of Object.entries(vars)) style.setProperty(name, value);
    return () => {
      for (const name of Object.keys(vars)) style.removeProperty(name);
    };
  }, [paletteId]);

  useEffect(() => {
    const container = stageRef.current;
    const bubble = bubbleRef.current;
    const space = spaceRef.current;
    const faceButton = faceButtonRef.current;
    if (!container || !bubble || !space || !faceButton) return;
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
          faceButton,
          copy: startCopy,
          modelUrl,
          carModelUrl,
          deckDesign: deckDesignRef.current,
          palette: paletteById(paletteId),
        });
        // Unmounted while the model loaded: tear the new tour straight down.
        if (cancelled) {
          handle.destroy();
          return;
        }
        handleRef.current = handle;
        // Rebuilt for a new palette: go back to where the old tour was.
        const restore = restoreScrollRef.current;
        restoreScrollRef.current = null;
        if (restore !== null) window.scrollTo(0, restore);
        // The language or the deck design changed while the model loaded.
        if (copyRef.current !== startCopy) handle.setCopy(copyRef.current);
        handle.setDeckDesign(deckDesignRef.current);
        handle.setFaceStyle(faceStyleRef.current);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        console.error("Robot tour could not start; showing the plain page.", error);
        document.documentElement.dataset.tour = "off";
      });

    return () => {
      cancelled = true;
      // Taking the pins down shortens the page; remember where we were.
      if (handleRef.current) restoreScrollRef.current = window.scrollY;
      handleRef.current?.destroy();
      handleRef.current = null;
    };
  }, [modelUrl, carModelUrl, paletteId]);

  return (
    <>
      <div ref={spaceRef} className={styles.space} aria-hidden="true" />
      <div ref={stageRef} className={styles.stage} aria-hidden="true" />
      <button
        ref={faceButtonRef}
        className={styles.faceToggle}
        type="button"
        aria-label={faceToggleLabel}
        aria-pressed={faceStyle === "features"}
        title={faceToggleLabel}
        onClick={onFaceToggle}
      />
      <div className={styles.overlay} aria-hidden="true">
        <div ref={bubbleRef} className={styles.bubble}>
          <span data-tour-bubble-text />
        </div>
      </div>
      {PICKER && mounted && (
        <DesignPicker
          deckDesign={deckDesign}
          onDeckDesign={setDeckDesign}
          palette={paletteId}
          onPalette={setPaletteId}
        />
      )}
    </>
  );
}
