import { clamp, lerp, smoothstep } from "./math";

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

export interface JoggedRoadOptions {
  /** Road distance between stops. Stop i is at distance (i + 1) * spacing. */
  spacing: number;
  /** Number of stops. */
  count: number;
  /** How far back (towards -z) the back straights sit. */
  depth: number;
  /** Straight road before distance 0, so the car can drive in from the left. */
  leadIn: number;
  /** Straight road after the last stop. */
  tail: number;
  /** Angle of the diagonals, in radians (default 45°). */
  turn?: number;
  /** Length of road over which each corner is rounded off. */
  bend?: number;
  step?: number;
}

export const newRoadPoint = (): RoadPoint => ({ x: 0, z: 0, heading: 0 });

/**
 * Builds the experience road, seen from the side: it runs left to right and,
 * before each stop, cuts diagonally to the back, then (before the next stop)
 * diagonally to the front again, with a straight stretch at every stop.
 *
 *        ____        ____
 *       /    \      /
 *  ----/      \----/
 *
 * Distance 0 is at the origin, on the front straight.
 */
export function joggedRoad(options: JoggedRoadOptions): RoadPath {
  const { spacing, count, depth, leadIn, tail } = options;
  const turn = options.turn ?? Math.PI / 4;
  const bend = options.bend ?? 2.5;
  const step = options.step ?? 0.25;
  const diagonal = depth / Math.sin(turn);
  const end = count * spacing + tail;

  // Diagonal i sits halfway to stop i: to the back (-turn) for even i, so the
  // first stop is at the back, and to the front (+turn) for odd i.
  const headingAt = (s: number) => {
    let heading = Math.PI / 2;
    for (let i = 0; i < count; i++) {
      const centre = (i + 0.5) * spacing;
      const from = centre - diagonal / 2;
      const to = centre + diagonal / 2;
      const pulse =
        smoothstep(from - bend / 2, from + bend / 2, s) -
        smoothstep(to - bend / 2, to + bend / 2, s);
      heading += (i % 2 === 0 ? -turn : turn) * pulse;
    }
    return heading;
  };

  const n = Math.ceil((end + leadIn) / step) + 1;
  const path: RoadPath = {
    start: -leadIn,
    step,
    x: new Float64Array(n),
    z: new Float64Array(n),
    heading: new Float64Array(n),
  };
  let x = -leadIn;
  let z = 0;
  for (let i = 0; i < n; i++) {
    const s = path.start + i * step;
    path.x[i] = x;
    path.z[i] = z;
    path.heading[i] = headingAt(s);
    // Midpoint rule keeps the samples one `step` of arc length apart.
    const mid = headingAt(s + step / 2);
    x += Math.sin(mid) * step;
    z -= Math.cos(mid) * step;
  }
  return path;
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
