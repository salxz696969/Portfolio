import { clamp, lerp } from "./math";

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
  /** 0, every stop, then a final stretch past the last landmark. */
  waypoints: number[];
}

export interface DrivePlanOptions {
  /** Road distance of each landmark, in driving order, all past 0. */
  signs: readonly number[];
  lookAhead: number;
  /** How far past the last landmark the drive ends. */
  tail: number;
}

export function planDrive({ signs, lookAhead, tail }: DrivePlanOptions): DrivePlan {
  const stops = signs.map((sign) => sign - lookAhead);
  const end = (signs.at(-1) ?? 0) + tail;
  return { stops, waypoints: [0, ...stops, end] };
}

/** Road distance for a scroll progress of 0..1. */
export function distanceAt(plan: DrivePlan, progress: number): number {
  return lerp(0, plan.waypoints.at(-1)!, clamp(progress));
}

/** Scroll progress at which the car reaches stop `index`. */
export function progressAtStop(plan: DrivePlan, index: number): number {
  return plan.stops[index]! / plan.waypoints.at(-1)!;
}
