/**
 * The custom accent: every shade the page and the scene need, worked out from
 * one colour the visitor picks, by the same recipe as the preset accents in
 * globals.css (a bright shade for dark mode, a deep one for buttons and light
 * mode, a near-black page in its hue). The shades are set on <html> as
 * --custom-* properties, which html[data-accent="custom"] maps onto the usual
 * tokens. They are saved with the colour, so the boot script in
 * site/Document.tsx only has to copy them back before paint.
 */

type Hsl = [h: number, s: number, l: number];

function hexToRgb(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHsl([r, g, b]: [number, number, number]): Hsl {
  const [rn, gn, bn] = [r / 255, g / 255, b / 255];
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h =
    max === rn ? (gn - bn) / d + (gn < bn ? 6 : 0) : max === gn ? (bn - rn) / d + 2 : (rn - gn) / d + 4;
  return [h / 6, s, l];
}

function hslToRgb([h, s, l]: Hsl): [number, number, number] {
  const k = (n: number) => (n + h * 12) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return [f(0), f(8), f(4)].map((v) => Math.round(v * 255)) as [number, number, number];
}

const toHex = (rgb: [number, number, number]) => `#${rgb.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
const toTriplet = (rgb: [number, number, number]) => rgb.join(" ");

/** True for a 6-digit hex colour such as #3a7bd5. */
export const isHexColor = (value: unknown): value is string =>
  typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);

/** The --custom-* properties for `hex`, by name. */
export function customAccentVars(hex: string): Record<string, string> {
  const [h, s0] = rgbToHsl(hexToRgb(hex));
  // A gray stays gray; any real colour is made vivid enough to read as an accent.
  const s = s0 < 0.12 ? s0 : Math.min(Math.max(s0, 0.62), 0.92);
  const page = s0 < 0.12 ? s0 : 0.55;
  const shade = (l: number, sat = s) => hslToRgb([h, sat, l]);
  const accent = shade(0.66);
  const light = shade(0.36);
  return {
    "--custom-accent": toHex(accent),
    "--custom-accent-rgb": toTriplet(accent),
    "--custom-accent-dim": toHex(shade(0.55)),
    "--custom-accent-ink": toHex(shade(0.09, Math.min(s, 0.8))),
    "--custom-button": toHex(shade(0.38)),
    "--custom-tint": toHex(shade(0.93)),
    "--custom-bg": toHex(shade(0.05, page)),
    "--custom-bg-deep": toHex(shade(0.035, page)),
    "--custom-bg-raise": toHex(shade(0.08, page)),
    "--custom-panel-rgb": toTriplet(shade(0.09, Math.min(page * 1.6, 1))),
    "--custom-surface": toHex(shade(0.09, page * 0.9)),
    "--custom-surface-sunk": toHex(shade(0.065, page)),
    "--custom-light-accent": toHex(light),
    "--custom-light-accent-rgb": toTriplet(light),
    "--custom-light-accent-dim": toHex(shade(0.29)),
  };
}
