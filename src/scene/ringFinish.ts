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
  /** The rim's colours (the accent, its light tint, its deeper shade, a pale one), spread evenly round the ring once and blended. */
  get rainbow(): readonly string[] {
    const p = scenePalette();
    return [p.accent, mixHex(p.accent, p.tint, 0.6), p.accentDim, mixHex(p.accentDim, "#ffffff", 0.3)];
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
    return mixHex("#ffffff", scenePalette().accent, 0.03);
  },
  get inside() {
    return mixHex("#d4dbe2", scenePalette().accentDim, 0.12);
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
