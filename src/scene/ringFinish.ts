/**
 * The look of the tech-stack drum and the robot's tablets, picked in the ring
 * style mixer: navy hologram glass, white text, accent numbers and a rainbow
 * rim in aurora colours round the top and bottom edges. The accent itself is
 * the palette's (`scenePalette().accent`).
 */
export const RING_FINISH = {
  /** Glass colour, drawn at 50–62% over the page. */
  surface: "#1b2a4a",
  /** The drum's inner wall, shaded darker towards the bottom. */
  inside: "#1b2a4a",
  text: "#ffffff",
  /** Tech names under the logos. */
  label: "rgba(255, 255, 255, 0.88)",
  /** The rim's colours (aurora: violet, mint, sky, pink), spread evenly round the ring once and blended. */
  rainbow: ["#a78bfa", "#5eead4", "#60a5fa", "#f472b6"],
  /** Rim thickness (tube radius) in deck units. */
  rimTube: 0.009,
  /** Strength of the pool of light under the drum. */
  floorLight: 0.14,
} as const;

const channels = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/** Blends two "#rrggbb" colours: `t` 0 is `a`, 1 is `b`. */
export function mixHex(a: string, b: string, t: number): string {
  const x = channels(a);
  const y = channels(b);
  return `#${x.map((v, i) => Math.round(v + (y[i]! - v) * t).toString(16).padStart(2, "0")).join("")}`;
}

/** The rainbow's colour at `t` round the ring (0 … 1, wrapping), blending between its stops. */
export function rainbowAt(t: number, stops: readonly string[] = RING_FINISH.rainbow): string {
  const n = stops.length;
  const f = (((t % 1) + 1) % 1) * n;
  const i = Math.floor(f) % n;
  return mixHex(stops[i]!, stops[(i + 1) % n]!, f - Math.floor(f));
}
