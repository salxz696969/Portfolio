import { clamp, lerp } from "./math";

/**
 * A road centreline on the ground plane, sampled every `step` units of arc
 * length starting at distance `start`. Heading 0 points down -z (away from the
 * camera); a positive heading turns right (+x), so π/2 runs left to right.
 */
export interface RoadPath {
  start: number;
  step: number;
  x: Float64Array;
  z: Float64Array;
  heading: Float64Array;
}

export interface RoadPoint {
  x: number;
  z: number;
  heading: number;
}

export interface CornerRoadOptions {
  /** Corners of the route on the ground plane, in driving order. */
  points: readonly { x: number; z: number }[];
  /** The tightest radius of each corner's eased bend. */
  radius: number;
  /** Road distance at the first point (negative to put distance 0 further along). */
  startDistance?: number;
  step?: number;
}

export const newRoadPoint = (): RoadPoint => ({ x: 0, z: 0, heading: 0 });

/** Heading of the direction (dx, dz). */
export const headingOf = (dx: number, dz: number) => Math.atan2(dx, -dz);

/** `angle` wrapped into -π … π. */
const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

/** How a bend's heading turns along it: eased in and out (its curvature rises from 0 and falls back). */
const easeTurn = (t: number) => t * t * (3 - 2 * t);
/** The eased bend is at its tightest in the middle, this many times its average curvature. */
const EASE_PEAK = 1.5;

/**
 * A bend from heading `from` to `to`, never tighter than `radius`: its
 * length, and how far before the corner it starts (and past it it ends),
 * measured along the straights. Being symmetric, the bend meets both
 * straights at the same distance from their corner.
 */
export function easedBend(from: number, to: number, radius: number) {
  const length = EASE_PEAK * radius * Math.abs(to - from);
  const steps = 64;
  let dx = 0;
  let dz = 0;
  for (let i = 0; i < steps; i++) {
    const heading = lerp(from, to, easeTurn((i + 0.5) / steps));
    dx += (Math.sin(heading) * length) / steps;
    dz -= (Math.cos(heading) * length) / steps;
  }
  const sx = Math.sin(from) + Math.sin(to);
  const sz = -Math.cos(from) - Math.cos(to);
  return { length, tangent: Math.hypot(dx, dz) / Math.hypot(sx, sz) };
}

/**
 * Builds a road through a list of corners: straight lines between them, each
 * corner rounded off with an eased bend no tighter than `radius`. The heading never wraps, so it
 * can be used for rotations directly.
 */
export function cornerRoad(options: CornerRoadOptions): RoadPath {
  const { points, radius } = options;
  const step = options.step ?? 0.25;
  if (points.length < 2) throw new Error("cornerRoad: needs at least two points");

  // Headings of the straights, unwrapped so each corner turns the short way.
  const headings: number[] = [];
  const lengths: number[] = [];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!;
    const b = points[i]!;
    const raw = headingOf(b.x - a.x, b.z - a.z);
    const previous = headings.at(-1);
    headings.push(previous === undefined ? raw : previous + wrap(raw - previous));
    lengths.push(Math.hypot(b.x - a.x, b.z - a.z));
  }

  // Pieces of heading along the road: a straight keeps it; a bend eases its
  // heading in and out (`easeTurn`), so it tightens gradually from the
  // straight and opens out again, as a real road's transition curves do,
  // never tighter than `radius`.
  const pieces: { length: number; from: number; to: number }[] = [];
  let cut = 0;
  for (let i = 0; i < headings.length; i++) {
    const turn = i + 1 < headings.length ? headings[i + 1]! - headings[i]! : 0;
    const bend = turn !== 0 ? easedBend(headings[i]!, headings[i + 1]!, radius) : null;
    const tangent = bend?.tangent ?? 0;
    pieces.push({ length: lengths[i]! - cut - tangent, from: headings[i]!, to: headings[i]! });
    if (bend) pieces.push({ length: bend.length, from: headings[i]!, to: headings[i + 1]! });
    cut = tangent;
  }
  const total = pieces.reduce((sum, piece) => sum + piece.length, 0);

  const headingAt = (d: number) => {
    let left = d;
    for (const piece of pieces) {
      if (left <= piece.length) {
        return lerp(piece.from, piece.to, piece.length > 0 ? easeTurn(left / piece.length) : 1);
      }
      left -= piece.length;
    }
    return pieces.at(-1)!.to;
  };

  const n = Math.ceil(total / step) + 1;
  const path: RoadPath = {
    start: options.startDistance ?? 0,
    step,
    x: new Float64Array(n),
    z: new Float64Array(n),
    heading: new Float64Array(n),
  };
  let x = points[0]!.x;
  let z = points[0]!.z;
  for (let i = 0; i < n; i++) {
    const d = i * step;
    path.x[i] = x;
    path.z[i] = z;
    path.heading[i] = headingAt(d);
    // Midpoint rule keeps the samples one `step` of arc length apart.
    const mid = headingAt(d + step / 2);
    x += Math.sin(mid) * step;
    z -= Math.cos(mid) * step;
  }
  return path;
}

/** Road distance of the point on the centreline closest to (x, z). */
export function nearestDistance(path: RoadPath, x: number, z: number): number {
  let best = Infinity;
  let at = 0;
  for (let i = 0; i < path.x.length; i++) {
    const d = Math.hypot(path.x[i]! - x, path.z[i]! - z);
    if (d < best) {
      best = d;
      at = i;
    }
  }
  return path.start + at * path.step;
}

export const pathEnd = (path: RoadPath) => path.start + (path.x.length - 1) * path.step;

/** Point at road distance `s`. Past either end the road continues straight. */
export function sampleRoad(path: RoadPath, s: number, out: RoadPoint): RoadPoint {
  const last = path.x.length - 1;
  const f = (s - path.start) / path.step;
  const i = clamp(Math.floor(f), 0, last - 1);
  const t = clamp(f - i);
  out.heading = lerp(path.heading[i]!, path.heading[i + 1]!, t);
  out.x = lerp(path.x[i]!, path.x[i + 1]!, t);
  out.z = lerp(path.z[i]!, path.z[i + 1]!, t);

  const beyond = f < 0 ? f * path.step : f > last ? (f - last) * path.step : 0;
  if (beyond !== 0) {
    out.x += Math.sin(out.heading) * beyond;
    out.z -= Math.cos(out.heading) * beyond;
  }
  return out;
}

/** Shortest distance from (x, z) to the centreline, checking every `stride`th sample. */
export function distanceToRoad(path: RoadPath, x: number, z: number, stride = 4): number {
  let best = Infinity;
  for (let i = 0; i < path.x.length; i += stride) {
    best = Math.min(best, Math.hypot(path.x[i]! - x, path.z[i]! - z));
  }
  return best;
}
