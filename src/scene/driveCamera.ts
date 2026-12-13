import { lerp, locate, smoothstep } from "./math";
import { newRoadPoint, sampleRoad, type RoadPath } from "./roadPath";
import { CITY_END, CITY_START, MAP_STOPS, NR3_START, RIVER_EAST, RIVER_WEST } from "./townLayout";

/**
 * The drive's camera, which changes its angle along the road: close and high
 * over the market at home, low behind the car out on National Road 3, then
 * round to the front through the rice fields, high over Phnom Penh's roofs,
 * wide across the Tonle Sap, and back to the usual view at every stop, so the
 * landmark and its card read the same each time. Pure maths, unit-tested.
 *
 * The camera also turns with the road, so the road always runs left to right
 * on screen and the camera always looks from the road's right-hand side,
 * where only low things stand (`TownMap.buildTown`'s headroom): `yaw` is how
 * far round from straight across the road it looks (positive: more from
 * behind the car, negative: more from ahead), kept well within a right angle.
 */
export interface DriveShot {
  /** Radians round from looking straight across the road at the car. */
  yaw: number;
  /** How far the camera looks down, in radians. Never under 0.52 (the headroom's sight line). */
  tilt: number;
  /** Camera distance, times the screen's usual one. */
  far: number;
}

/** The usual view: from a little behind the car's right, looking down 32°. */
export const STANDARD: DriveShot = { yaw: 0.3, tilt: 0.56, far: 1 };

/** The lowest the camera may look down, and the furthest round it may turn. */
export const MIN_TILT = 0.52;
export const MAX_YAW = 0.9;

interface Key extends DriveShot {
  /** Road distance this shot is held at. */
  s: number;
}

const key = (s: number, { yaw, tilt, far }: DriveShot): Key => ({ s, yaw, tilt, far });
const RIVER = (RIVER_WEST + RIVER_EAST) / 2;

/** Each stop's view is held from this far before its landmark to this far past it. */
const HOLD_BEFORE = 16;
const HOLD_AFTER = 6;

/**
 * Between later stops, the camera swings to one of these and back. Looking
 * from further behind (more yaw) or further back (more `far`) brings more of
 * the map into view, so more to draw: these stay modest.
 */
const BETWEEN: readonly DriveShot[] = [
  { yaw: 0.55, tilt: 0.68, far: 1 },
  { yaw: -0.05, tilt: 0.62, far: 1.05 },
];

function shots(): Key[] {
  const stops = MAP_STOPS.slice(1).map((stop) => stop.s);
  const keys: Key[] = [
    key(-40, { yaw: 0.5, tilt: 0.74, far: 1 }), // pulling out of home, over the market's roofs
    key(22, { yaw: 0.05, tilt: 0.66, far: 1.05 }), // the market, seen from in front
    key(NR3_START + 18, { yaw: 0.7, tilt: 0.54, far: 0.95 }), // out on National Road 3, low behind the car
    key(NR3_START + 70, { yaw: -0.15, tilt: 0.58, far: 1.05 }), // round to the front, through the rice fields
    key(CITY_START + 10, { yaw: 0.4, tilt: 0.82, far: 1.15 }), // Phnom Penh, high over the roofs
    key(CITY_END + 6, { yaw: 0.65, tilt: 0.7, far: 1.05 }),
    key(RIVER - 22, { yaw: 0.65, tilt: 0.56, far: 1.05 }), // up the bridge from behind
    key(RIVER + 6, { yaw: -0.3, tilt: 0.56, far: 1.2 }), // across the river, wide, from downstream (open water: little to draw)
  ];
  stops.forEach((s, i) => {
    keys.push(key(s - HOLD_BEFORE, STANDARD), key(s + HOLD_AFTER, STANDARD));
    const next = stops[i + 1];
    if (next !== undefined) keys.push(key((s + HOLD_AFTER + next - HOLD_BEFORE) / 2, BETWEEN[i % BETWEEN.length]!));
  });
  return keys;
}

export const SHOTS: readonly Key[] = shots();
const AT = SHOTS.map((shot) => shot.s);

/** The camera's shot at road distance `s`, eased between the keyed shots. */
export function shotAt(s: number, out: DriveShot = { ...STANDARD }): DriveShot {
  const { index, t } = locate(AT, s);
  const a = SHOTS[index]!;
  const b = SHOTS[Math.min(index + 1, SHOTS.length - 1)]!;
  const e = smoothstep(0, 1, t);
  out.yaw = lerp(a.yaw, b.yaw, e);
  out.tilt = lerp(a.tilt, b.tilt, e);
  out.far = lerp(a.far, b.far, e);
  return out;
}

const point = newRoadPoint();

/**
 * The road's heading round road distance `s`, averaged over `reach` either
 * side, so the camera turns into a corner before the car does and out of it
 * after, never with a jolt. Headings never wrap (`cornerRoad`).
 */
export function roadTurn(path: RoadPath, s: number, reach = 18): number {
  const samples = 12;
  let sum = 0;
  for (let i = 0; i <= samples; i++) sum += sampleRoad(path, s - reach + (2 * reach * i) / samples, point).heading;
  return sum / (samples + 1);
}
