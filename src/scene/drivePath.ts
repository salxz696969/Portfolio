import { clamp, lerp } from "./math";

/**
 * The experience drive: how far the car has driven along the road for a given
 * scroll progress.
 *
 * Signs stand every `spacing` units of road, and stop i is where sign i is
 * `lookAhead` units in front of the car. Scroll progress is split into equal
 * segments between stops and the car drives through them at a steady pace,
 * without stopping: each stop's card pops up as the car passes its sign.
 */
export interface DrivePlan {
  /** Road distance at each stop, one per sign. */
  stops: number[];
  /** 0, every stop, then a final stretch past the last sign. */
  waypoints: number[];
}

export interface DrivePlanOptions {
  count: number;
  spacing: number;
  carZ: number;
  lookAhead: number;
}

export function planDrive({ count, spacing, carZ, lookAhead }: DrivePlanOptions): DrivePlan {
  const stops = Array.from({ length: count }, (_, i) => (i + 1) * spacing + carZ - lookAhead);
  const end = (stops.at(-1) ?? 0) + spacing;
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

/**
 * How far along each stop's own leg the car is (0 = previous stop, 1 = arrived),
 * for the progress bar under the cards.
 */
export function legProgress(plan: DrivePlan, distance: number): number[] {
  return plan.stops.map((stop, i) => {
    const from = plan.waypoints[i]!;
    return clamp((distance - from) / (stop - from));
  });
}

/** Index of the stop the car is at or has most recently passed, or -1 before the first. */
export function currentStop(plan: DrivePlan, distance: number): number {
  let current = -1;
  plan.stops.forEach((stop, i) => {
    if (distance >= stop - 0.5) current = i;
  });
  return current;
}
