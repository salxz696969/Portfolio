// Brand logos (simple-icons, CC0) for the tech stack and the social links, plus
// the few logos simple-icons doesn't ship. Every path uses a 24Ã—24 box. Plain
// UI symbols use Phosphor (components/ui/icons.tsx).
import {
  siAngular,
  siClaude,
  siCloudflare,
  siDart,
  siDocker,
  siExpress,
  siFastapi,
  siFirebase,
  siFlutter,
  siGit,
  siGithub,
  siGooglegemini,
  siGradio,
  siGraphql,
  siJavascript,
  siJson,
  siMaplibre,
  siMeilisearch,
  siModelcontextprotocol,
  siMongodb,
  siMui,
  siMysql,
  siNestjs,
  siNextdotjs,
  siNodedotjs,
  siOpencode,
  siPandas,
  siPostgresql,
  siPrisma,
  siPython,
  siReact,
  siRedis,
  siRust,
  siScikitlearn,
  siSqlite,
  siSvelte,
  siTailscale,
  siTailwindcss,
  siThreedotjs,
  siTokio,
  siTypescript,
  siUv,
} from "simple-icons";

/**
 * The drawn shape's box inside the 24Ã—24 grid (x, y, width, height), measured
 * with getBBox. A logo beside a button's label is cropped to it, so CSS can
 * size the drawing itself (`.btn-logo` in globals.css).
 */
export type Ink = readonly [number, number, number, number];

export interface Icon {
  path: string;
  /** Brand color or a published light mark for dark backgrounds. */
  color: string;
  /** Published brand artwork for the tech stack. */
  stackAsset?: string;
  /** The published image is a white mark that turns dark on light backgrounds. */
  stackLightMark?: boolean;
  /** Only the icons used beside a button label need one. */
  ink?: Ink;
  /** The path's cut-outs need fill-rule evenodd. */
  evenOdd?: boolean;
  /** A white mark made for dark backgrounds: light mode turns it dark (globals.css `[data-light-mark]`). */
  lightMark?: boolean;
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
  siFirebase,
  siFlutter,
  siGit,
  siGithub,
  siGooglegemini,
  siGradio,
  siGraphql,
  siJavascript,
  siJson,
  siMaplibre,
  siMeilisearch,
  siModelcontextprotocol,
  siMongodb,
  siMui,
  siMysql,
  siNestjs,
  siNextdotjs,
  siNodedotjs,
  siOpencode,
  siPandas,
  siPostgresql,
  siPrisma,
  siPython,
  siReact,
  siRedis,
  siRust,
  siScikitlearn,
  siSqlite,
  siSvelte,
  siTailscale,
  siTailwindcss,
  siThreedotjs,
  siTokio,
  siTypescript,
  siUv,
];

// Logos simple-icons doesn't ship.
const custom: Record<string, Icon> = {
  codex: {
    // A terminal prompt: chevron and underscore.
    path: "M3.6 6.3 5 4.9l6.1 6.1L5 17.1l-1.4-1.4 4.7-4.7zM11.5 16.5h9v2h-9z",
    color: "#e6f1ff",
    // Its published artwork is white too.
    lightMark: true,
  },
  linkedin: {
    // LinkedIn's own [in] logo (brand.linkedin.com, in-logo.zip, LI-In-Bug.png),
    // traced from its pixels without the Â® mark. Their rules: blue, black or white only.
    path: "M1.54 0H22.46A1.52 1.52 0 0 1 23.98 1.52V22.48A1.52 1.52 0 0 1 22.46 24H1.54A1.52 1.52 0 0 1 0.02 22.48V1.52A1.52 1.52 0 0 1 1.54 0zM3.29 5.37a2.06 2.06 0 1 0 4.12 0a2.06 2.06 0 1 0 -4.12 0zM3.56 9H7.1V20.42H3.56zM9.38 9L12.72 9L12.76 10.57L12.85 10.52L13.39 9.81L13.75 9.49L14.15 9.22L14.96 8.87L15.31 8.78L15.54 8.78L15.58 8.73L16.79 8.73L16.84 8.78L17.19 8.78L17.24 8.82L17.64 8.87L18.18 9.04L18.63 9.27L19.12 9.63L19.48 10.03L19.75 10.43L20.01 11.01L20.24 11.82L20.44 13.48L20.44 20.42L16.9 20.42L16.88 14.06L16.84 13.57L16.66 12.85L16.48 12.49L16.3 12.27L15.81 11.96L15.27 11.82L14.51 11.87L14.06 12L13.75 12.18L13.43 12.49L13.25 12.76L13.03 13.39L12.94 13.93L12.92 20.42L9.38 20.42z",
    color: "#0a66c2",
    ink: [0, 0, 24, 24],
    evenOdd: true,
  },
};

// Published white variants for the dark panels.
const LIGHT_MARKS = new Set([
  "angular",
  "express",
  "github",
  "json",
  "modelcontextprotocol",
  "nextdotjs",
  "opencode",
  "pandas",
  "prisma",
  "rust",
  "tailscale",
  "threedotjs",
  "tokio",
]);

// See public/stack-logos/SOURCES.md for the original artwork.
const STACK_ASSETS = new Set([
  "angular",
  "claude",
  "cloudflare",
  "codex",
  "dart",
  "docker",
  "express",
  "fastapi",
  "flutter",
  "git",
  "github",
  "googlegemini",
  "javascript",
  "modelcontextprotocol",
  "mongodb",
  "nestjs",
  "nextdotjs",
  "nodedotjs",
  "opencode",
  "postgresql",
  "python",
  "react",
  "sqlite",
  "svelte",
  "tailwindcss",
  "typescript",
]);

const table = new Map<string, Icon>();
for (const icon of brand) {
  table.set(icon.slug, {
    path: icon.path,
    color: LIGHT_MARKS.has(icon.slug) ? "#ffffff" : `#${icon.hex}`,
    ink: BRAND_INK[icon.slug],
    lightMark: LIGHT_MARKS.has(icon.slug) || undefined,
  });
}
for (const [key, icon] of Object.entries(custom)) table.set(key, icon);
// Version the changed artwork so browsers replace their cached copies.
const REVISED_STACK_MARKS = new Set(["claude", "googlegemini", "modelcontextprotocol"]);
const WHITE_STACK_MARKS = new Set(["codex", "modelcontextprotocol", "github", "express", "opencode"]);
for (const key of STACK_ASSETS) {
  const revision = REVISED_STACK_MARKS.has(key) ? "?v=2" : "";
  const icon = getIcon(key);
  icon.stackAsset = `/stack-logos/${key}.png${revision}`;
  icon.stackLightMark = WHITE_STACK_MARKS.has(key);
}

export function getIcon(key: string): Icon {
  const icon = table.get(key);
  if (!icon) throw new Error(`Unknown icon "${key}"`);
  return icon;
}
