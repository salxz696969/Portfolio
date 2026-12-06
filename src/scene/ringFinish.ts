import { Color } from "three";
import { mixHex, scenePalette } from "./palette";

/**
 * The look of the tech-stack drum and the robot's tablets: hologram glass
 * tinted with the accent (navy for azure, deep green for emerald), white
 * text, accent numbers and a rim round the top and bottom edges in the
 * accent's shades. The colours come from the palette (`scenePalette()`, read
 * from the page's CSS when the tour is built), so they follow the accent.
 */
export const RING_FINISH = {
  /** Glass colour, drawn at 50–62% over the page: the page's dark tinted with the accent. */
  get surface() {
    const p = scenePalette();
    return mixHex(p.bg, p.accent, 0.18);
  },
  /** The drum's inner wall, shaded darker towards the bottom. */
  get inside() {
    return RING_FINISH.surface;
  },
  text: "#ffffff",
  /** Tech names under the logos. */
  label: "rgba(255, 255, 255, 0.88)",
  /**
   * The rim's colours, spread evenly round the ring once and blended: a
   * rainbow of the hues on either side of the accent's own (as the old aurora
   * rim ran violet, mint, sky and pink round azure), so it follows the accent.
   */
  get rainbow(): readonly string[] {
    return accentRainbow(scenePalette().accent);
  },
  /** Rim thickness (tube radius) in deck units. */
  rimTube: 0.009,
  /** Strength of the pool of light under the drum. */
  floorLight: 0.14,
};

/**
 * The drum in light mode: frosted white glass with a faint accent tint and
 * near-black text, so it sits on the light page instead of standing out as a
 * dark slab. The rim stays. The robot's tablets keep the dark finish, like
 * its face screen.
 */
export const RING_FINISH_LIGHT = {
  get surface() {
    return mixHex("#ffffff", scenePalette().accentDim, 0.07);
  },
  get inside() {
    return mixHex("#b8c0c9", scenePalette().accentDim, 0.2);
  },
  get text() {
    return mixHex("#0b1118", scenePalette().accentDim, 0.15);
  },
  label: "rgba(11, 20, 26, 0.82)",
};

/** The parts of the finish that change with the page's theme. */
export interface DrumFinish {
  surface: string;
  inside: string;
  text: string;
  label: string;
}

export const drumFinish = (theme: "light" | "dark"): DrumFinish =>
  theme === "light" ? RING_FINISH_LIGHT : RING_FINISH;

export { mixHex };

/** The rainbow's colour at `t` round the ring (0 … 1, wrapping), blending between its stops. */
export function rainbowAt(t: number, stops: readonly string[] = RING_FINISH.rainbow): string {
  const n = stops.length;
  const f = (((t % 1) + 1) % 1) * n;
  const i = Math.floor(f) % n;
  return mixHex(stops[i]!, stops[(i + 1) % n]!, f - Math.floor(f));
}

/** Hue steps (in turns) round the accent for the rim's rainbow, and each stop's lightness. */
const RAINBOW_STEPS: readonly [hue: number, light: number][] = [
  [-0.11, 0.66],
  [0, 0.6],
  [0.09, 0.68],
  [0.2, 0.72],
];

/** Four rainbow stops round `accent`'s hue, vivid and light enough to glow on either page. */
export function accentRainbow(accent: string): string[] {
  const hsl = { h: 0, s: 0, l: 0 };
  new Color(accent).getHSL(hsl);
  const s = Math.max(hsl.s, 0.75);
  return RAINBOW_STEPS.map(([dh, l]) => `#${new Color().setHSL((hsl.h + dh + 1) % 1, s, l).getHexString()}`);
}
