import { shiftHex, type Hsl } from "@/lib/color";
import { isPaletteId, paletteById, type Palette } from "@/scene/palette";

/** The palette's colour fields (everything but id, label and glow). */
export type ColorKey = Exclude<keyof Palette, "id" | "label" | "glow">;

/** The colour sets the tuner adjusts together. */
export const TUNING_GROUPS = [
  {
    id: "background",
    label: "Background",
    keys: [
      ["bg", "Page"],
      ["bgDeep", "Deep"],
      ["bgRaise", "Raised / fog"],
    ],
  },
  {
    id: "primary",
    label: "Primary",
    keys: [
      ["accent", "Accent"],
      ["accentDim", "Accent dim"],
      ["accentInk", "Text on accent"],
    ],
  },
  {
    id: "text",
    label: "Text",
    keys: [
      ["text", "Text"],
      ["muted", "Muted"],
      ["muted2", "Muted 2"],
    ],
  },
  {
    id: "tint",
    label: "Tint (3D lights)",
    keys: [["tint", "Lamps / windows"]],
  },
] as const satisfies readonly {
  id: string;
  label: string;
  keys: readonly (readonly [ColorKey, string])[];
}[];

export type GroupId = (typeof TUNING_GROUPS)[number]["id"];

export const NO_SHIFT: Hsl = { h: 0, s: 0, l: 0 };

/** A base palette plus a hue/saturation/lightness shift per colour set. */
export interface Tuning {
  base: Palette;
  shifts: Record<GroupId, Hsl>;
}

const noShifts = () =>
  Object.fromEntries(TUNING_GROUPS.map((group) => [group.id, { ...NO_SHIFT }])) as Record<
    GroupId,
    Hsl
  >;

export const tuningFrom = (base: Palette): Tuning => ({ base: { ...base }, shifts: noShifts() });

/** The palette the tuning gives: each set's colours moved by that set's shift. */
export function tunedPalette({ base, shifts }: Tuning): Palette {
  const palette: Palette = { ...base, id: "custom", label: "Custom" };
  for (const group of TUNING_GROUPS) {
    for (const [key] of group.keys) palette[key] = shiftHex(base[key], shifts[group.id]);
  }
  return palette;
}

/**
 * Sets one colour to exactly `hex`. Its set's shift is baked into the base
 * first (and reset), so the picked colour is what shows.
 */
export function setColor(tuning: Tuning, key: ColorKey, hex: string): Tuning {
  const group = TUNING_GROUPS.find((g) => g.keys.some(([k]) => k === key));
  if (!group) return tuning;
  const base = { ...tuning.base };
  for (const [k] of group.keys) base[k] = shiftHex(base[k], tuning.shifts[group.id]);
  base[key] = hex.toLowerCase();
  return { base, shifts: { ...tuning.shifts, [group.id]: { ...NO_SHIFT } } };
}

const HEX = /^#[0-9a-f]{6}$/i;
const COLOR_KEYS = TUNING_GROUPS.flatMap((group) => group.keys.map(([key]) => key));

const isHsl = (value: unknown): value is Hsl =>
  typeof value === "object" &&
  value !== null &&
  ["h", "s", "l"].every((k) => Number.isFinite((value as Record<string, unknown>)[k]));

/** Reads a saved tuning back, or null if it is missing or malformed. */
export function parseTuning(raw: string | null): Tuning | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as {
      base?: Record<string, unknown>;
      shifts?: Record<string, unknown>;
    };
    const base = data.base;
    const isHex = (value: unknown) => typeof value === "string" && HEX.test(value);
    if (!base || !COLOR_KEYS.every((key) => isHex(base[key]))) return null;
    if (typeof base.glow !== "number" || !Number.isFinite(base.glow)) return null;
    const fallback = paletteById(isPaletteId(base.id) ? base.id : "azure");
    const shifts = noShifts();
    for (const group of TUNING_GROUPS) {
      const shift = data.shifts?.[group.id];
      if (isHsl(shift)) shifts[group.id] = { h: shift.h, s: shift.s, l: shift.l };
    }
    return {
      base: {
        ...fallback,
        ...Object.fromEntries(COLOR_KEYS.map((key) => [key, base[key]])),
        id: typeof base.id === "string" ? base.id : fallback.id,
        label: typeof base.label === "string" ? base.label : fallback.label,
        glow: Math.min(1, Math.max(0, base.glow)),
      },
      shifts,
    };
  } catch {
    return null;
  }
}

/** The palette as a `PALETTES` entry, ready to paste into src/scene/palette.ts. */
export function paletteSource(palette: Palette, id = "custom", label = "Custom"): string {
  const lines = [
    `id: ${JSON.stringify(id)},`,
    `label: ${JSON.stringify(label)},`,
    ...COLOR_KEYS.map((key) => `${key}: ${JSON.stringify(palette[key])},`),
    `glow: ${Math.round(palette.glow * 100) / 100},`,
  ];
  return `{\n${lines.map((line) => `  ${line}`).join("\n")}\n},`;
}

/** The same colours as the `:root` block of src/styles/globals.css. */
export function cssSource(palette: Palette): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(palette.accent.slice(i, i + 2), 16));
  return [
    `--bg: ${palette.bg};`,
    `--bg-deep: ${palette.bgDeep};`,
    `--bg-raise: ${palette.bgRaise};`,
    `--accent-rgb: ${r} ${g} ${b};`,
    `--glow: ${Math.round(palette.glow * 100) / 100};`,
    `--accent: ${palette.accent};`,
    `--accent-dim: ${palette.accentDim};`,
    `--accent-ink: ${palette.accentInk};`,
    `--text: ${palette.text};`,
    `--muted: ${palette.muted};`,
    `--muted-2: ${palette.muted2};`,
  ].join("\n");
}

/** The fields the 3D scene reads; changing any other needs no rebuild. */
export const sceneKey = (p: Palette) =>
  [p.bg, p.bgDeep, p.bgRaise, p.accent, p.tint, p.glow].join("|");
