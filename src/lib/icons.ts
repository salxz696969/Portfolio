// Brand icons for the tech stack (simple-icons, CC0) plus a few hand-drawn
// glyphs for things simple-icons doesn't ship. Every path uses a 24×24 box.
import {
  siAngular,
  siClaude,
  siCloudflare,
  siDart,
  siDocker,
  siExpress,
  siFastapi,
  siFlutter,
  siGit,
  siGithub,
  siGooglegemini,
  siGraphql,
  siJavascript,
  siModelcontextprotocol,
  siMongodb,
  siMysql,
  siNestjs,
  siNextdotjs,
  siNodedotjs,
  siOpencode,
  siPostgresql,
  siPython,
  siReact,
  siRedis,
  siSqlite,
  siSvelte,
  siTailwindcss,
  siTypescript,
} from "simple-icons";

/**
 * The drawn shape's box inside the 24×24 grid (x, y, width, height), measured
 * with getBBox; a stroked shape adds half its stroke on every side. An icon
 * beside a button's label is cropped to it, so CSS can make the shape exactly
 * as tall as the capitals (`.btn-glyph` in globals.css).
 */
export type Ink = readonly [number, number, number, number];

export interface Icon {
  path: string;
  /** Brand color, already lightened when the original is too dark for a navy background. */
  color: string;
  /** Only the icons used beside a button label need one. */
  ink?: Ink;
}

/** Ink boxes of the brand icons used in buttons. */
const BRAND_INK: Record<string, Ink> = {
  github: [0, 0.297, 24, 23.406],
};

const brand = [
  siAngular,
  siClaude,
  siCloudflare,
  siDart,
  siDocker,
  siExpress,
  siFastapi,
  siFlutter,
  siGit,
  siGithub,
  siGooglegemini,
  siGraphql,
  siJavascript,
  siModelcontextprotocol,
  siMongodb,
  siMysql,
  siNestjs,
  siNextdotjs,
  siNodedotjs,
  siOpencode,
  siPostgresql,
  siPython,
  siReact,
  siRedis,
  siSqlite,
  siSvelte,
  siTailwindcss,
  siTypescript,
];

// Hand-drawn glyphs (not brand logos).
const custom: Record<string, Icon> = {
  codex: {
    // A terminal prompt: chevron and underscore.
    path: "M3.6 6.3 5 4.9l6.1 6.1L5 17.1l-1.4-1.4 4.7-4.7zM11.5 16.5h9v2h-9z",
    color: "#e6f1ff",
  },
  linkedin: {
    path: "M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zm3.3 4.6v8.7h2.8V9.6zm1.4-4.2a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2zm3.4 4.2v8.7h2.8v-4.3c0-1.2.3-2.3 1.7-2.3s1.5 1.3 1.5 2.4v4.2h2.8v-4.8c0-2.4-.5-4.2-3.3-4.2-1.3 0-2.2.7-2.6 1.4V9.6z",
    color: "#4aa3ff",
    ink: [3, 3, 18, 18],
  },
  mail: {
    path: "M3 6.5A2.5 2.5 0 0 1 5.5 4h13A2.5 2.5 0 0 1 21 6.5v11a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5zm2.3-.5L12 11.2 18.7 6zM5 7.9v9.6c0 .3.2.5.5.5h13c.3 0 .5-.2.5-.5V7.9l-7 5.4z",
    color: "#e6f1ff",
    ink: [3, 4, 18, 16],
  },
  phone: {
    path: "M6.6 3.2c.6-.3 1.3-.1 1.6.5l1.6 3.2c.3.5.2 1.2-.3 1.6L8 9.8a11.6 11.6 0 0 0 6.2 6.2l1.3-1.5c.4-.5 1.1-.6 1.6-.3l3.2 1.6c.6.3.8 1 .5 1.6l-.9 1.9c-.4.9-1.4 1.4-2.4 1.2C10.4 19.3 4.7 13.6 3.4 6.5c-.2-1 .3-2 1.2-2.4z",
    color: "#e6f1ff",
    ink: [3.356, 3.062, 17.582, 17.482],
  },
  pin: {
    path: "M12 2a7 7 0 0 1 7 7c0 5-7 13-7 13S5 14 5 9a7 7 0 0 1 7-7zm0 4.3a2.7 2.7 0 1 0 0 5.4 2.7 2.7 0 0 0 0-5.4z",
    color: "#e6f1ff",
  },
};

/** Lighten very dark brand colors so they read on the navy background. */
function readable(hex: string): string {
  const n = parseInt(hex, 16);
  const r = (n >> 16) & 255,
    g = (n >> 8) & 255,
    b = n & 255;
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  if (lum > 0.28) return `#${hex}`;
  if (lum < 0.12) return "#e6f1ff";
  // Mix halfway towards white.
  const mix = (c: number) => Math.round(c + (255 - c) * 0.55);
  return `#${[mix(r), mix(g), mix(b)].map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}

const table = new Map<string, Icon>();
for (const icon of brand) {
  table.set(icon.slug, { path: icon.path, color: readable(icon.hex), ink: BRAND_INK[icon.slug] });
}
for (const [key, icon] of Object.entries(custom)) table.set(key, icon);

export function getIcon(key: string): Icon {
  const icon = table.get(key);
  if (!icon) throw new Error(`Unknown icon "${key}"`);
  return icon;
}
