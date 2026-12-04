import { clamp } from "./math";

/**
 * Which project the showcase is on, continuously: 0 is the first, `count - 1`
 * the last, 1.5 halfway between the second and third. It moves at a steady
 * pace with the scroll through the pinned section, with no stops, so the
 * projects scroll past like the rest of the page.
 */
export function railPosition(progress: number, count: number): number {
  return count < 2 ? 0 : clamp(progress) * (count - 1);
}

/** How far project `index` is from the front, in projects: negative has scrolled past, positive is still to come. Clamped to ±2. */
export const projectOffset = (position: number, index: number) => clamp(index - position, -2, 2);
