/**
 * The custom accent: every shade the page and the scene need, worked out from
 * one colour the visitor picks, by the same recipe as the preset accents in
 * globals.css (a bright shade for dark mode, a deep one for buttons and light
 * mode, a near-black page in its hue). The shades are set on <html> as
 * --custom-* properties, which html[data-accent="custom"] maps onto the usual
 * tokens. They are saved with the colour, so the boot script in
 * site/Document.tsx only has to copy them back before paint.
 */

export type Hsl = [h: number, s: number, l: number];
export type Hsv = [h: number, s: number, v: number];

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

export const hexToHsl = (hex: string) => rgbToHsl(hexToRgb(hex));
export const hslToHex = (hsl: Hsl) => toHex(hslToRgb(hsl));

export function hexToHsv(hex: string): Hsv {
  const [h, s, l] = hexToHsl(hex);
  const v = l + s * Math.min(l, 1 - l);
  return [h, v === 0 ? 0 : 2 * (1 - l / v), v];
}

export function hsvToHex([h, s, v]: Hsv): string {
  const l = v * (1 - s / 2);
  const hslSaturation = l === 0 || l === 1 ? 0 : (v - l) / Math.min(l, 1 - l);
  return hslToHex([h, hslSaturation, l]);
}

/** Resolves a CSS color to the opaque sRGB hex the site theme uses. */
export function cssColorToHex(input: string, context: CanvasRenderingContext2D): string | undefined {
  const value = input.trim();
  const color = /^(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(value) ? `#${value}` : value;

  // Invalid canvas colors leave the previous fill in place. Check against two
  // different fills so a valid black input still passes.
  context.fillStyle = "#000000";
  context.fillStyle = color;
  if (context.fillStyle === "#000000") {
    context.fillStyle = "#ffffff";
    context.fillStyle = color;
    if (context.fillStyle === "#ffffff") return;
  }

  const parsed = String(context.fillStyle);
  if (parsed.startsWith("rgba(")) {
    context.fillStyle = `rgb(${parsed.slice(5).split(",").slice(0, 3).join(",")})`;
  } else if (!isHexColor(parsed)) {
    context.fillStyle = `color(from ${parsed} srgb r g b / 1)`;
  }

  context.clearRect(0, 0, 1, 1);
  context.fillRect(0, 0, 1, 1);
  const pixel = context.getImageData(0, 0, 1, 1).data;
  return toHex([pixel[0]!, pixel[1]!, pixel[2]!]);
}

export const HEX_COLOR = /^#[0-9a-f]{6}$/i;

/** True for a 6-digit hex colour such as #3a7bd5. */
export const isHexColor = (value: unknown): value is string =>
  typeof value === "string" && HEX_COLOR.test(value);

function luminance([r, g, b]: [number, number, number]) {
  const linear = (channel: number) => {
    const srgb = channel / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

/** The --custom-* properties for `hex`, by name. */
export function customAccentVars(hex: string) {
  const [h, s0] = hexToHsl(hex);
  // A gray stays gray; any real colour is made vivid enough to read as an accent.
  const s = s0 < 0.12 ? s0 : Math.min(Math.max(s0, 0.62), 0.92);
  const page = s0 < 0.12 ? s0 : 0.55;
  const shade = (l: number, sat = s) => hslToRgb([h, sat, l]);
  const accent = shade(0.66);
  // Bright hues such as yellow need a deeper shade to reach 4.5:1 with white
  // button text and with the page's lightly tinted background.
  const readableShade = (lightness: number, background: [number, number, number]) => {
    const maxLuminance = (luminance(background) + 0.05) / 4.5 - 0.05;
    let rgb = shade(lightness);
    while (luminance(rgb) > maxLuminance) {
      lightness -= 0.01;
      rgb = shade(lightness);
    }
    return rgb;
  };
  const mix = (base: number, tint: number) => Math.round(base * 0.96 + tint * 0.04);
  const lightPage: [number, number, number] = [mix(248, accent[0]), mix(250, accent[1]), mix(251, accent[2])];
  const light = readableShade(0.36, lightPage);
  return {
    "--custom-accent": toHex(accent),
    "--custom-accent-rgb": toTriplet(accent),
    "--custom-accent-dim": toHex(shade(0.55)),
    "--custom-accent-ink": toHex(shade(0.09, Math.min(s, 0.8))),
    "--custom-button": toHex(readableShade(0.38, [255, 255, 255])),
    "--custom-tint": toHex(shade(0.93)),
    "--custom-bg": toHex(shade(0.05, page)),
    "--custom-bg-deep": toHex(shade(0.035, page)),
    "--custom-bg-raise": toHex(shade(0.08, page)),
    "--custom-panel-rgb": toTriplet(shade(0.09, Math.min(page * 1.6, 1))),
    "--custom-surface": toHex(shade(0.09, page * 0.9)),
    "--custom-surface-sunk": toHex(shade(0.065, page)),
    "--custom-light-accent": toHex(light),
    "--custom-light-accent-rgb": toTriplet(light),
    "--custom-light-accent-dim": toHex(readableShade(0.29, lightPage)),
  };
}
