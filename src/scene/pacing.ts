// The scroll's speed limit through the tour's stops (the tech-stack groups,
// the projects, the experience stops), so a fast scroll can't fly past them.
// Pure maths, unit-tested; `ScrollPacer.ts` applies it to Lenis.

import { clamp, smoothstep } from "./math";

/** A stretch of scroll with stops in it, and its speed limit. */
export interface PaceZone {
  /** Scroll offsets, ascending, at least two (its edges). */
  stops: number[];
  /**
   * The speed limit's stretch, from a little before the first stop (where
   * the section comes into view) to a little after the last, and how far the
   * scroll's target may lead the page there (px; `leadForSpeed`).
   */
  from: number;
  to: number;
  lead: number;
  /**
   * Near each stop the limit tightens, down to `stopLead` on the stop
   * itself, easing back to the full lead `slowWidth` px away.
   */
  slowWidth: number;
  stopLead: number;
}

/**
 * The lead that holds Lenis to `screensPerSecond`: it closes `lerp` × 60 of
 * the gap to its target a second, so the target's lead sets the top speed.
 */
export const leadForSpeed = (screensPerSecond: number, screenHeight: number, lerp: number) =>
  (screensPerSecond * screenHeight) / (lerp * 60);

/** The speed limit's lead at `y` in `zone`: tighter near each stop (`slowWidth`, `stopLead`). */
export function leadAt(zone: PaceZone, y: number): number {
  let distance = Infinity;
  for (const stop of zone.stops) distance = Math.min(distance, Math.abs(y - stop));
  const ease = zone.slowWidth > 0 ? smoothstep(0, zone.slowWidth, distance) : 1;
  return zone.stopLead + (zone.lead - zone.stopLead) * ease;
}

/** Two scroll offsets closer than this (px) count as the same place. */
export const PACE_EPSILON = 2;

/** The zone whose speed limit covers `y` (`from` … `to`), or null. */
export function limitAt(zones: readonly PaceZone[], y: number): PaceZone | null {
  return zones.find((zone) => y >= zone.from - PACE_EPSILON && y <= zone.to + PACE_EPSILON) ?? null;
}

/**
 * The speed limit: inside a zone's stretch the scroll's target may lead the
 * page by at most the zone's lead there (`leadAt`). Coming from outside, the
 * target may reach only `lead` past the stretch's edge, so a fast scroll
 * slows down smoothly as it arrives instead of rushing through the first stop.
 */
export function capTarget(zones: readonly PaceZone[], current: number, target: number): number {
  const zone = limitAt(zones, current);
  if (zone) {
    const lead = leadAt(zone, current);
    return clamp(target, current - lead, current + lead);
  }
  let capped = target;
  for (const other of zones) {
    if (target > current && other.from > current && other.from <= capped) capped = Math.min(capped, other.from + other.lead);
    if (target < current && other.to < current && other.to >= capped) capped = Math.max(capped, other.to - other.lead);
  }
  return capped;
}
