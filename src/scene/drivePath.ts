import { clamp, lerp } from "./math";
import { sampleRoad, type RoadPath, type RoadPoint } from "./roadPath";
import { DRIVE_LANE, HOME_GARAGE, MAP_STOPS, PAVEMENT, STREET } from "./townLayout";

const HOME = MAP_STOPS[0]!;
const EXIT_RADIUS = 4;
const EXIT_TURN_Z = HOME.z + DRIVE_LANE - EXIT_RADIUS;
const EXIT_MERGE = HOME.x + EXIT_RADIUS;
const EXIT_TURN_START = EXIT_MERGE - (Math.PI / 2) * EXIT_RADIUS;
const GARAGE_ORIGIN_Z = HOME.z - STREET / 2 - PAVEMENT;
export const GARAGE_FRONT_Z = GARAGE_ORIGIN_Z + HOME_GARAGE.front;
export const DRIVE_START = EXIT_TURN_START + GARAGE_ORIGIN_Z + HOME_GARAGE.parked - EXIT_TURN_Z;
export const DRIVE_CLEAR = EXIT_MERGE + 4;

/** Drive forward out of the garage, then turn onto the road's right lane. */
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
 * The car drives the whole way at one steady pace, without stopping, so a
 * long stretch (through the city) takes more scrolling than a short one;
 * each stop's card pops up as the car passes its landmark.
 */
export interface DrivePlan {
  /** Road distance at each stop, one per landmark. */
  stops: number[];
  /** The start, every stop, then a final stretch past the last landmark. */
  waypoints: number[];
}

export interface DrivePlanOptions {
  /** Road distance of each landmark, in driving order. */
  signs: readonly number[];
  /** Where the drive begins, defaulting to the road's origin. */
  start?: number;
  lookAhead: number;
  /** How far past the last landmark the drive ends. */
  tail: number;
}

export function planDrive({ signs, start = 0, lookAhead, tail }: DrivePlanOptions): DrivePlan {
  const stops = signs.map((sign) => sign - lookAhead);
  const end = (signs.at(-1) ?? 0) + tail;
  return { stops, waypoints: [start, ...stops, end] };
}

/** Road distance for a scroll progress of 0..1. */
export function distanceAt(plan: DrivePlan, progress: number): number {
  return lerp(plan.waypoints[0]!, plan.waypoints.at(-1)!, clamp(progress));
}

/** Scroll progress at which the car reaches stop `index`. */
export function progressAtStop(plan: DrivePlan, index: number): number {
  const start = plan.waypoints[0]!;
  return (plan.stops[index]! - start) / (plan.waypoints.at(-1)! - start);
}
