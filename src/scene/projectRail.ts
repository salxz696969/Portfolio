import { smoothstep } from "./math";

/**
 * Where `y` falls among the projects' centres (sorted, top to bottom), as a
 * continuous index: 0 at the first project's centre or above it, `n - 1` at the
 * last one's or below it, 1.5 halfway between the second and third.
 */
export function listPosition(centres: readonly number[], y: number): number {
  const n = centres.length;
  if (n < 2) return 0;
  if (y <= centres[0]!) return 0;
  for (let i = 1; i < n; i++) {
    const a = centres[i - 1]!;
    const b = centres[i]!;
    if (y <= b) return i - 1 + (b > a ? (y - a) / (b - a) : 1);
  }
  return n - 1;
}

/**
 * `offset` between two places on a loop of `count` (a gallery that wraps
 * round), taken the short way: in [-count/2, count/2).
 */
export function loopOffset(offset: number, count: number): number {
  if (count < 1) return 0;
  const half = count / 2;
  return ((((offset + half) % count) + count) % count) - half;
}

/**
 * Which side of the line the robot stands on at a list position. Even
 * projects have their screenshot on the left (side -1), odd ones on the
 * right (+1); halfway between two projects it crosses the line.
 */
export function railSide(position: number): number {
  const p = Math.max(0, position);
  const n = Math.floor(p);
  const from = n % 2 === 0 ? -1 : 1;
  return from * (1 - 2 * smoothstep(0.38, 0.62, p - n));
}
