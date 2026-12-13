import { lerp, locate, smoothstep } from "./math";
import { newRoadPoint, sampleRoad, type RoadPath } from "./roadPath";
import { BRIDGE_EAST, BRIDGE_WEST, CITY_END, CITY_START, MAP_STOPS, NR3_START, RIVER_EAST, RIVER_WEST } from "./townLayout";

/**
 * The drive's camera, which changes its angle along the road like a car
 * film: close on the car as it pulls out through the market, a low chase
 * behind it onto National Road 3, a long-lens tracking shot from the side
 * through the rice fields, a crane up over Phnom Penh's roofs, low behind
 * the car up the bridge's ramp, then wide from downstream across the Tonle
 * Sap with the ferries below, and back to the usual view at every stop, so
 * the landmark and its card read the same each time. Pure maths,
 * unit-tested; `Tour.followCar` eases the camera to these shots over time
 * as well, so a quick scroll never whips it round.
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
  /**
   * The lens: 1 is the usual one, more is longer (narrower). Pulled back
   * with a long lens, the car stays the same size and the scene behind it
   * flattens, like a tracking shot from a camera car; and a narrower view
   * draws less, never more.
   */
  zoom: number;
}

/** The usual view: from a little behind the car's right, looking down 32°. */
export const STANDARD: DriveShot = { yaw: 0.3, tilt: 0.56, far: 1, zoom: 1 };

/** The lowest the camera may look down, and the furthest round it may turn. */
export const MIN_TILT = 0.52;
export const MAX_YAW = 0.9;

interface Key extends DriveShot {
  /** Road distance this shot is held at. */
  s: number;
}

const key = (s: number, { yaw, tilt, far, zoom }: DriveShot): Key => ({ s, yaw, tilt, far, zoom });
const RIVER = (RIVER_WEST + RIVER_EAST) / 2;

/** Each stop's view is held from this far before its landmark to this far past it. */
const HOLD_BEFORE = 16;
const HOLD_AFTER = 6;

/**
 * Between later stops, the camera moves to one of these and back: a close
 * chase, a long-lens tracking shot from ahead, a crane up. Pulling back
 * comes with a longer lens, so no more of the map comes into view.
 */
const BETWEEN: readonly DriveShot[] = [
  { yaw: 0.65, tilt: 0.62, far: 0.9, zoom: 1 },
  { yaw: -0.15, tilt: 0.56, far: 1.35, zoom: 1.3 },
  { yaw: 0.25, tilt: 0.86, far: 1.1, zoom: 1.05 },
];

function shots(): Key[] {
  const stops = MAP_STOPS.slice(1).map((stop) => stop.s);
  const keys: Key[] = [
    key(-40, { yaw: 0.5, tilt: 0.74, far: 1, zoom: 1 }), // pulling out of home, over the market's roofs
    key(24, { yaw: 0.02, tilt: 0.62, far: 0.86, zoom: 1 }), // in close among the stalls, from in front
    key(NR3_START + 18, { yaw: 0.75, tilt: 0.53, far: 0.9, zoom: 1 }), // out on National Road 3, a low chase
    key(NR3_START + 70, { yaw: -0.12, tilt: 0.55, far: 1.4, zoom: 1.35 }), // long lens from the side, through the rice fields
    key(CITY_START - 6, { yaw: 0.2, tilt: 0.72, far: 1.1, zoom: 1.05 }),
    key(CITY_START + 30, { yaw: 0.45, tilt: 0.9, far: 1.2, zoom: 1.1 }), // Phnom Penh, craned up over the roofs
    key(CITY_END + 12, { yaw: 0.6, tilt: 0.66, far: 1, zoom: 1 }),
    key(BRIDGE_WEST + 8, { yaw: 0.8, tilt: 0.53, far: 0.92, zoom: 1 }), // low behind the car, up the ramp
    key(RIVER - 4, { yaw: -0.4, tilt: 0.58, far: 1.25, zoom: 1.05 }), // wide from downstream: the height, the ferries below
    key(BRIDGE_EAST + 4, { yaw: 0.35, tilt: 0.64, far: 1.05, zoom: 1 }),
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
  out.zoom = lerp(a.zoom, b.zoom, e);
  return out;
}

const point = newRoadPoint();

/**
 * The road's heading round road distance `s`, a weighted average over
 * `reach` either side (heaviest at `s`, fading to nothing at the ends), so
 * the camera starts turning well before a bend and comes out of it in one
 * long, even sweep. Headings never wrap (`cornerRoad`).
 */
export function roadTurn(path: RoadPath, s: number, reach = 30): number {
  const samples = 24;
  let sum = 0;
  let weights = 0;
  for (let i = 0; i <= samples; i++) {
    const u = (2 * i) / samples - 1;
    const weight = 1 + Math.cos(Math.PI * u);
    sum += weight * sampleRoad(path, s + reach * u, point).heading;
    weights += weight;
  }
  return sum / weights;
}
