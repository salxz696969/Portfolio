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
  /** Radius each corner is rounded off with. */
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

/**
 * Builds a road through a list of corners: straight lines between them, each
 * corner rounded off with an arc of `radius`. The heading never wraps, so it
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

  // Pieces of heading along the road: a straight keeps it, an arc turns it evenly.
  const pieces: { length: number; from: number; to: number }[] = [];
  let cut = 0;
  for (let i = 0; i < headings.length; i++) {
    const turn = i + 1 < headings.length ? headings[i + 1]! - headings[i]! : 0;
    const tangent = radius * Math.tan(Math.abs(turn) / 2);
    pieces.push({ length: lengths[i]! - cut - tangent, from: headings[i]!, to: headings[i]! });
    if (turn !== 0) pieces.push({ length: radius * Math.abs(turn), from: headings[i]!, to: headings[i + 1]! });
    cut = tangent;
  }
  const total = pieces.reduce((sum, piece) => sum + piece.length, 0);

  const headingAt = (d: number) => {
    let left = d;
    for (const piece of pieces) {
      if (left <= piece.length) return lerp(piece.from, piece.to, piece.length > 0 ? left / piece.length : 1);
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
