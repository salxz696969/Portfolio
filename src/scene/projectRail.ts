import { clamp, smoothstep } from "./math";

/** Share of each project's scroll slot spent holding still on it (the rest slides to the next). */
export const PROJECT_HOLD = 0.4;

/**
 * Which project the showcase is on, continuously: 0 is the first, `count - 1`
 * the last, 1.5 halfway between the second and third. Scroll through the
 * pinned section sets it: each project gets an equal slot, holds still for
 * `hold` of it and eases into the next for the rest, so the slides follow the
 * scroll smoothly instead of jumping. The first and last projects hold for
 * the start and end of the pin.
 */
export function railPosition(progress: number, count: number, hold = PROJECT_HOLD): number {
  if (count < 2) return 0;
  const x = clamp(clamp(progress) * count - 0.5, 0, count - 1);
  const index = Math.min(Math.floor(x), count - 2);
  const edge = clamp(hold) / 2;
  return index + smoothstep(edge, 1 - edge, x - index);
}

/** How far project `index` is from the front, clamped to -1 (gone past) … 1 (still to come). */
export const projectOffset = (position: number, index: number) => clamp(index - position, -1, 1);
