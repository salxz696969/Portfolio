import { clamp, lerp } from "./math";

/**
 * The experience drive: how far the car has driven along the road for a given
 * scroll progress.
 *
 * Each stop is `lookAhead` units short of its landmark's road distance.
 * Scroll progress is split into equal segments between stops and the car
 * drives through them at a steady pace, without stopping: each stop's card
 * pops up as the car passes its landmark.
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
  const segments = plan.waypoints.length - 1;
  const scaled = clamp(progress) * segments;
  const index = Math.min(segments - 1, Math.floor(scaled));
  return lerp(plan.waypoints[index]!, plan.waypoints[index + 1]!, scaled - index);
}

/** Scroll progress at which the car reaches stop `index`. */
export function progressAtStop(plan: DrivePlan, index: number): number {
  return (index + 1) / (plan.waypoints.length - 1);
}
