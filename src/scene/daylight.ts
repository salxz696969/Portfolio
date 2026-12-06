import { clamp, lerp, smoothstep } from "./math";

/**
 * The light of one time of day on the experience map. Colours are 0xrrggbb;
 * `sun` is the direction the sunlight comes from, in scene space (camera
 * right, up, towards the camera).
 */
export interface Daylight {
  sky: number;
  ground: number;
  skyIntensity: number;
  sunColor: number;
  sunIntensity: number;
  sun: readonly [number, number, number];
  fog: number;
  /** How much of the studio reflections the car and robot keep. */
  environment: number;
  /** 0 by day … 1 at night: lit windows, street lamps, string lights. */
  night: number;
}

export const MORNING: Daylight = {
  sky: 0xd4e8ff,
  ground: 0x7d8a5c,
  skyIntensity: 1.05,
  sunColor: 0xffd9a8,
  sunIntensity: 1.9,
  sun: [8, 5, 6],
  fog: 0xcfe2f2,
  environment: 1,
  night: 0,
};

export const AFTERNOON: Daylight = {
  sky: 0xdcefff,
  ground: 0x8a9466,
  skyIntensity: 1.05,
  sunColor: 0xfff4e2,
  sunIntensity: 2.2,
  sun: [2, 10, 4],
  fog: 0xd8ebf8,
  environment: 1,
  night: 0,
};

export const EVENING: Daylight = {
  sky: 0xf0966a,
  ground: 0x4a3a56,
  skyIntensity: 0.9,
  sunColor: 0xff7f40,
  sunIntensity: 2.2,
  sun: [-9, 3, 3],
  fog: 0x9a7486,
  environment: 0.55,
  night: 0.4,
};

export const NIGHT: Daylight = {
  sky: 0x3c5390,
  ground: 0x0b1020,
  skyIntensity: 0.6,
  sunColor: 0x9cb8ff,
  sunIntensity: 0.55,
  sun: [-3, 8, -4],
  fog: 0x0b1428,
  environment: 0.2,
  night: 1,
};

export interface DaylightKey {
  /** Road distance at which this light is reached. */
  at: number;
  light: Daylight;
}

/** Channel-wise blend of two 0xrrggbb colours. */
export function mixColor(a: number, b: number, t: number): number {
  const k = clamp(t);
  let out = 0;
  for (const shift of [16, 8, 0]) {
    const ca = (a >> shift) & 255;
    const cb = (b >> shift) & 255;
    out |= Math.round(lerp(ca, cb, k)) << shift;
  }
  return out;
}

export function mixDaylight(a: Daylight, b: Daylight, t: number, out: Daylight = { ...a }): Daylight {
  const k = clamp(t);
  out.sky = mixColor(a.sky, b.sky, k);
  out.ground = mixColor(a.ground, b.ground, k);
  out.skyIntensity = lerp(a.skyIntensity, b.skyIntensity, k);
  out.sunColor = mixColor(a.sunColor, b.sunColor, k);
  out.sunIntensity = lerp(a.sunIntensity, b.sunIntensity, k);
  out.sun = [lerp(a.sun[0], b.sun[0], k), lerp(a.sun[1], b.sun[1], k), lerp(a.sun[2], b.sun[2], k)];
  out.fog = mixColor(a.fog, b.fog, k);
  out.environment = lerp(a.environment, b.environment, k);
  out.night = lerp(a.night, b.night, k);
  return out;
}

/** The light at road distance `s`: each key holds until the next, eased between them. */
export function daylightAt(keys: readonly DaylightKey[], s: number, out?: Daylight): Daylight {
  const first = keys[0]!;
  if (s <= first.at) return mixDaylight(first.light, first.light, 0, out);
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1]!;
    const b = keys[i]!;
    if (s <= b.at) return mixDaylight(a.light, b.light, smoothstep(a.at, b.at, s), out);
  }
  const last = keys.at(-1)!;
  return mixDaylight(last.light, last.light, 0, out);
}
