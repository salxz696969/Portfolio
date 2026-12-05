import { clamp, smoothstep } from "./math";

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

/** A point on screen, in pixels. */
export interface Point {
  x: number;
  y: number;
}

/**
 * Where the robot stands at a list position, given a spot for each project
 * (under its screenshot): at a project's spot, and halfway between two
 * projects crossing over to the next one's, the same moment `railSide` does.
 */
export function spotAt(spots: readonly Point[], position: number, out: Point): Point {
  const n = spots.length;
  if (n === 0) return out;
  const p = clamp(position, 0, n - 1);
  const i = Math.min(Math.floor(p), n - 1);
  const a = spots[i]!;
  const b = spots[Math.min(i + 1, n - 1)]!;
  const t = smoothstep(0.38, 0.62, p - i);
  out.x = a.x + (b.x - a.x) * t;
  out.y = a.y + (b.y - a.y) * t;
  return out;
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
