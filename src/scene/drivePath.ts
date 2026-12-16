import { clamp, lerp } from "./math";
import { sampleRoad, type RoadPath, type RoadPoint } from "./roadPath";
import { DRIVE_LANE, HOME_PARKED_Z, MAP_STOPS, PAVEMENT, STREET } from "./townLayout";

const HOME = MAP_STOPS[0]!;
const EXIT_RADIUS = 4;
const EXIT_TURN_Z = HOME.z + DRIVE_LANE - EXIT_RADIUS;
const EXIT_MERGE = HOME.x + EXIT_RADIUS;
const EXIT_TURN_START = EXIT_MERGE - (Math.PI / 2) * EXIT_RADIUS;
const HOME_PAVEMENT_Z = HOME.z - STREET / 2 - PAVEMENT;
export const DRIVE_START = EXIT_TURN_START + HOME_PAVEMENT_Z + HOME_PARKED_Z - EXIT_TURN_Z;
export const DRIVE_CLEAR = EXIT_MERGE + 4;

/** Drive forward from the house's path, then turn onto the road's right lane. */
export function sampleDrive(path: RoadPath, distance: number, out: RoadPoint): RoadPoint {
  if (distance < EXIT_MERGE) {
    const turn = Math.max(0, (distance - EXIT_TURN_START) / EXIT_RADIUS);
    out.x = HOME.x + EXIT_RADIUS * (1 - Math.cos(turn));
    out.z = EXIT_TURN_Z + EXIT_RADIUS * Math.sin(turn) + Math.min(0, distance - EXIT_TURN_START);
    out.heading = Math.PI - turn;
    return out;
  }
  sampleRoad(path, distance, out);
  out.x += Math.cos(out.heading) * DRIVE_LANE;
  out.z += Math.sin(out.heading) * DRIVE_LANE;
  return out;
}

/** Leave a full gap at the driveway when traffic is waiting. */
export function waitingTrafficDistance(index: number, spacing: number, jitter: number): number {
  return HOME.x + spacing * (index + 0.2 + 0.6 * jitter);
}

/** Stop traffic before a reverse trip through the merge resets it to the waiting gaps. */
export function advanceTraffic(time: number, dt: number, distance: number): number {
  if (distance < EXIT_MERGE) return 0;
  return distance >= DRIVE_CLEAR ? time + dt : time;
}

/**
 * The experience drive: how far the car has driven along the road for a given
 * scroll progress.
 *
 * Each stop is `lookAhead` units short of its landmark's road distance.
 * The car drives the whole way without stopping, so a long stretch (through
 * the city) takes more scrolling than a short one; each stop's card pops up
 * as the car passes its landmark. Where the road is `slow` (its bends, the
 * bridge) a unit of road takes that many times the scrolling, so at the
 * same scroll speed the car brakes into a bend and accelerates out of it.
 */
export interface DrivePlan {
  /** Road distance at each stop, one per landmark. */
  stops: number[];
  /** The start, every stop, then a final stretch past the last landmark. */
  waypoints: number[];
  /** The scrolling the whole drive takes, in road units at full speed. */
  span: number;
  /** Scrolling (in those units) from the start to every `STEP` of road, when the pace varies. */
  cost: Float64Array | null;
}

/** Road between the entries of a plan's `cost`. */
const STEP = 0.5;
/** The least scrolling a unit of road may take, so the plan's cost always rises. */
const MIN_PACE = 0.1;

export interface DrivePlanOptions {
  /** Road distance of each landmark, in driving order. */
  signs: readonly number[];
  /** Where the drive begins, defaulting to the road's origin. */
  start?: number;
  lookAhead: number;
  /** How far past the last landmark the drive ends. */
  tail: number;
  /** How many times the scrolling a unit of road at `s` takes (under 1 is quicker); 1 everywhere by default. */
  slow?: (s: number) => number;
}

export function planDrive({ signs, start = 0, lookAhead, tail, slow }: DrivePlanOptions): DrivePlan {
  const stops = signs.map((sign) => sign - lookAhead);
  const end = (signs.at(-1) ?? 0) + tail;
  const waypoints = [start, ...stops, end];
  if (!slow) return { stops, waypoints, span: end - start, cost: null };
  const n = Math.ceil((end - start) / STEP);
  const cost = new Float64Array(n + 1);
  for (let i = 1; i <= n; i++) {
    const from = start + (i - 1) * STEP;
    const to = Math.min(end, start + i * STEP);
    cost[i] = cost[i - 1]! + Math.max(MIN_PACE, slow((from + to) / 2)) * (to - from);
  }
  return { stops, waypoints, span: cost[n]!, cost };
}

/** Road distance for a scroll progress of 0..1. */
export function distanceAt(plan: DrivePlan, progress: number): number {
  const start = plan.waypoints[0]!;
  const end = plan.waypoints.at(-1)!;
  const { cost } = plan;
  if (!cost) return lerp(start, end, clamp(progress));
  const target = clamp(progress) * plan.span;
  let low = 0;
  let high = cost.length - 1;
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (cost[middle]! <= target) low = middle;
    else high = middle;
  }
  const a = cost[low]!;
  const b = cost[high]!;
  const from = start + low * STEP;
  const to = Math.min(end, start + high * STEP);
  return b > a ? lerp(from, to, (target - a) / (b - a)) : from;
}

/** Scroll progress at which the car reaches road distance `s`. */
export function progressAt(plan: DrivePlan, s: number): number {
  const start = plan.waypoints[0]!;
  const end = plan.waypoints.at(-1)!;
  const { cost } = plan;
  if (!cost) return (s - start) / (end - start);
  const f = clamp((s - start) / STEP, 0, cost.length - 1);
  const i = Math.min(Math.floor(f), cost.length - 2);
  return lerp(cost[i]!, cost[i + 1]!, f - i) / plan.span;
}

/** Scroll progress at which the car reaches stop `index`. */
export function progressAtStop(plan: DrivePlan, index: number): number {
  return progressAt(plan, plan.stops[index]!);
}
