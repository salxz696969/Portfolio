/**
 * Colour designs for the whole site: the page's CSS custom properties and the
 * 3D scene's colours come from the same palette. `glow` is how neon the scene
 * and the page's shadows are: 1 is the original glowing look, 0 is flat.
 *
 * The scene reads the palette when it is built (`setScenePalette` before
 * `createTour`), so switching palettes rebuilds the tour.
 */
export interface Palette {
  id: string;
  label: string;
  /** Page background, a slightly darker and a slightly lighter navy. */
  bg: string;
  bgDeep: string;
  bgRaise: string;
  /** Highlight colour for text, lines and buttons, and a darker version of it. */
  accent: string;
  accentDim: string;
  /** Text on an accent-coloured button. */
  accentInk: string;
  text: string;
  muted: string;
  muted2: string;
  /** Light tint of the accent: street lamps, lit windows, the robot's screen. */
  tint: string;
  /** Neon strength, 0 (flat) … 1 (glowing). */
  glow: number;
}

export const PALETTES = [
  {
    id: "neon",
    label: "Old: neon cyan",
    bg: "#000a1f",
    bgDeep: "#000c24",
    bgRaise: "#000f2e",
    accent: "#00c7ff",
    accentDim: "#009ac5",
    accentInk: "#00131f",
    text: "#eaf1ff",
    muted: "#b2bbcf",
    muted2: "#7b89a8",
    tint: "#9fe8ff",
    glow: 1,
  },
  {
    id: "sky",
    label: "Sky blue on navy",
    bg: "#0a1428",
    bgDeep: "#081123",
    bgRaise: "#0e1b34",
    accent: "#5ab8f5",
    accentDim: "#3b97d6",
    accentInk: "#04121f",
    text: "#e8eef8",
    muted: "#aab5c9",
    muted2: "#75849f",
    tint: "#bfe3fb",
    glow: 0,
  },
  {
    id: "ocean",
    label: "Ocean blue on navy",
    bg: "#061430",
    bgDeep: "#051128",
    bgRaise: "#0a1b3d",
    accent: "#3b94e8",
    accentDim: "#2672c4",
    accentInk: "#04122a",
    text: "#e6edf8",
    muted: "#a7b3ca",
    muted2: "#7181a1",
    tint: "#a9cdf3",
    glow: 0,
  },
  {
    id: "pale",
    label: "Pale sky on soft navy",
    bg: "#0d1b33",
    bgDeep: "#0b172c",
    bgRaise: "#12233f",
    accent: "#8fd0ff",
    accentDim: "#62afe6",
    accentInk: "#071526",
    text: "#edf2fa",
    muted: "#b1bccf",
    muted2: "#7d8ba6",
    tint: "#d3ecff",
    glow: 0,
  },
  {
    id: "azure",
    label: "Azure on deep navy",
    bg: "#030a17",
    bgDeep: "#020711",
    bgRaise: "#061022",
    accent: "#52c2ff",
    accentDim: "#1ca8fa",
    accentInk: "#021220",
    text: "#e6eef9",
    muted: "#a6b2c8",
    muted2: "#6f7f9d",
    tint: "#daf3ff",
    glow: 0,
  },
] as const satisfies readonly Palette[];

export type PaletteId = (typeof PALETTES)[number]["id"];

const channels = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/** Blends two "#rrggbb" colours: `t` 0 is `a`, 1 is `b` (CSS `color-mix(in srgb, …)`). */
export function mixHex(a: string, b: string, t: number): string {
  const x = channels(a);
  const y = channels(b);
  return `#${x.map((v, i) => Math.round(v + (y[i]! - v) * t).toString(16).padStart(2, "0")).join("")}`;
}

/**
 * The fog and ground colours for the page behind the scene: the palette's
 * dark page, or the light page, which is white with a faint tint of the
 * accent (globals.css, html[data-theme="light"] --bg: keep the two in step).
 * The scene keeps its palette's accent and screens (`Stage.setBackdrop`).
 */
export function sceneBackdrop(palette: Palette, theme: "light" | "dark") {
  if (theme === "dark") return { fog: palette.bgRaise, ground: palette.bg };
  return { fog: "#ffffff", ground: mixHex("#f8fafb", palette.accent, 0.04) };
}

/** The site's colours (keep src/styles/globals.css in step with it). */
export const DEFAULT_PALETTE: PaletteId = "azure";

export const isPaletteId = (value: unknown): value is PaletteId =>
  PALETTES.some((palette) => palette.id === value);

export const paletteById = (id: PaletteId): Palette =>
  PALETTES.find((palette) => palette.id === id) ?? PALETTES[0];

/** "#5ab8f5" → "90 184 245", for CSS `rgb(var(--x) / alpha)`. */
export function hexToRgbTriplet(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
}

/** "#5ab8f5" + 0.4 → "rgba(90, 184, 245, 0.4)", for canvas drawing. */
export function rgba(hex: string, alpha: number): string {
  return `rgba(${hexToRgbTriplet(hex).split(" ").join(", ")}, ${alpha})`;
}

/** "#5ab8f5" → 0x5ab8f5, for three.js colours. */
export const hexNumber = (hex: string) => parseInt(hex.slice(1), 16);

/** The CSS custom properties a palette sets on <html>. */
export function paletteCss(palette: Palette): Record<string, string> {
  return {
    "--bg": palette.bg,
    "--bg-deep": palette.bgDeep,
    "--bg-raise": palette.bgRaise,
    "--accent": palette.accent,
    "--accent-dim": palette.accentDim,
    "--accent-ink": palette.accentInk,
    "--accent-rgb": hexToRgbTriplet(palette.accent),
    "--text": palette.text,
    "--muted": palette.muted,
    "--muted-2": palette.muted2,
    "--glow": String(palette.glow),
  };
}

let current: Palette = paletteById(DEFAULT_PALETTE);

/** The palette the scene builds with. */
export const scenePalette = (): Palette => current;

/** Swaps in a new accent; what draws from the palette picks it up on its next draw. */
export function setSceneAccent(colors: Partial<Palette>) {
  current = { ...current, ...colors };
}

/** Sets the palette for scene objects built from now on. */
export function setScenePalette(palette: Palette) {
  current = palette;
}
