import { lerp, locate, smoothstep } from "./math";
import { newRoadPoint, sampleRoad, type RoadPath } from "./roadPath";
import { BRIDGE_EAST, BRIDGE_WEST, CORNER_RADIUS, CITY_END, CITY_START, MAP_STOPS, NR3_START, RIVER_EAST, RIVER_WEST } from "./townLayout";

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
 * Between later stops, the camera moves to one of these and back: in close
 * behind the car, a long-lens tracking shot from ahead (pulled far back, the
 * car the same size, the scene behind it flattened), a drone shot from high
 * above. Phones keep their distance (`Tour.followCar`), so they draw no more.
 */
const CLOSE_CHASE: DriveShot = { yaw: 0.75, tilt: 0.54, far: 0.68, zoom: 1 };
const LONG_LENS: DriveShot = { yaw: -0.2, tilt: 0.55, far: 1.9, zoom: 1.7 };
const DRONE: DriveShot = { yaw: 0.3, tilt: 1.02, far: 1.55, zoom: 1 };
const BETWEEN: readonly DriveShot[] = [CLOSE_CHASE, LONG_LENS, DRONE];

function shots(): Key[] {
  const stops = MAP_STOPS.slice(1).map((stop) => stop.s);
  const keys: Key[] = [
    key(-40, { yaw: 0.5, tilt: 0.74, far: 1, zoom: 1 }), // pulling out of home, over the market's roofs
    key(22, { yaw: 0.05, tilt: 0.58, far: 0.66, zoom: 1 }), // in close among the stalls, from in front
    key(NR3_START - 4, { yaw: 0.35, tilt: 0.98, far: 1.55, zoom: 1 }), // up and away over the junction onto National Road 3
    key(NR3_START + 40, CLOSE_CHASE), // down low behind the car
    key(NR3_START + 90, LONG_LENS), // long lens from the side, through the rice fields
    key(CITY_START - 4, { yaw: 0.15, tilt: 0.7, far: 1.2, zoom: 1.1 }),
    key(CITY_START + 28, { yaw: 0.45, tilt: 1.05, far: 1.6, zoom: 1.05 }), // Phnom Penh, craned high over the roofs
    key(CITY_END + 14, { yaw: 0.65, tilt: 0.6, far: 0.72, zoom: 1 }), // in close round the bend to the river
    key(BRIDGE_WEST + 10, { yaw: 0.85, tilt: 0.53, far: 0.75, zoom: 1 }), // low behind the car, up the ramp
    key(RIVER - 2, { yaw: -0.45, tilt: 0.72, far: 1.65, zoom: 1.05 }), // pulled right out from downstream: the height, the ferries below
    key(BRIDGE_EAST + 6, { yaw: 0.4, tilt: 0.66, far: 1.1, zoom: 1 }),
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
const ahead = newRoadPoint();

/**
 * How many times the scrolling a unit of road takes at `s` (`planDrive`'s
 * `slow`): up to `1 + BEND_SLOW` round a bend at its tightest, eased in well
 * before it and out after (the bend's sharpness averaged over `BRAKING`
 * either side), so the car brakes into every bend and pulls out of it; and
 * `1 + BRIDGE_SLOW` over the river, so the crossing plays out; and twice the
 * scrolling at each experience stop (`STOP_SLOW`), so its card has time.
 */
export const BEND_SLOW = 1.8;
export const BRIDGE_SLOW = 0.7;
const BRAKING = 16;
/**
 * At each experience stop the car goes half as fast (twice the scrolling)
 * from `STOP_BEFORE` before its landmark to `STOP_AFTER` past it, the
 * stretch its card shows over, easing down over `STOP_EASE` before and back up after.
 */
export const STOP_SLOW = 1;
export const STOP_BEFORE = 12;
export const STOP_AFTER = 8;
const STOP_EASE = 10;
const STOPS = MAP_STOPS.slice(1).map((stop) => stop.s);

/** 1 at a stop's landmark (and its card's stretch either side), easing to 0 away from it. */
function nearStop(s: number): number {
  let near = 0;
  for (const stop of STOPS) {
    const into = smoothstep(stop - STOP_BEFORE - STOP_EASE, stop - STOP_BEFORE, s);
    const out = 1 - smoothstep(stop + STOP_AFTER, stop + STOP_AFTER + STOP_EASE, s);
    near = Math.max(near, Math.min(into, out));
  }
  return near;
}

export function roadSlowness(path: RoadPath, s: number): number {
  const samples = 16;
  let sum = 0;
  let weights = 0;
  for (let i = 0; i <= samples; i++) {
    const u = (2 * i) / samples - 1;
    const weight = 1 + Math.cos(Math.PI * u);
    const at = s + BRAKING * u;
    const turn = Math.abs(sampleRoad(path, at + 1, ahead).heading - sampleRoad(path, at - 1, point).heading) / 2;
    // Curvature as a share of the tightest bend's (1 / CORNER_RADIUS).
    sum += weight * Math.min(1, turn * CORNER_RADIUS);
    weights += weight;
  }
  const bend = sum / weights;
  const bridge = smoothstep(RIVER_WEST - 14, RIVER_WEST, s) * (1 - smoothstep(RIVER_EAST, RIVER_EAST + 14, s));
  return 1 + BEND_SLOW * bend + BRIDGE_SLOW * bridge + STOP_SLOW * nearStop(s);
}

/**
 * The lead-in, from home to the first experience stop (the market, the rice
 * fields, Phnom Penh and the bridge), takes `LEAD_PACE` of the scrolling the
 * rest of the road would, so visitors reach the experience quickly while the
 * whole route still plays out. It eases back to full over `LEAD_EASE` before
 * the first stop's own slowdown begins, so the stops keep their pacing.
 */
export const LEAD_PACE = 0.4;
const LEAD_EASE = 40;
const LEAD_END = (STOPS[0] ?? 0) - STOP_BEFORE - STOP_EASE;

/** The share of the scrolling a unit of road takes in the lead-in: `LEAD_PACE` before the first stop, 1 from it on. */
export function leadInPace(s: number): number {
  return lerp(LEAD_PACE, 1, smoothstep(LEAD_END - LEAD_EASE, LEAD_END, s));
}

/** How many times the scrolling a unit of road takes at `s`, lead-in included (`planDrive`'s `slow`). */
export function drivePace(path: RoadPath, s: number): number {
  return roadSlowness(path, s) * leadInPace(s);
}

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
