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
 * Which side of the line the robot works on at a list position, and how far
 * the beam from its screen is on. Even projects have their screenshot on the
 * left (side -1), odd ones on the right (+1). Halfway between two projects
 * the beam goes off, the robot crosses the line, and it comes on again on the
 * other side.
 */
export function railSide(position: number): { side: number; beam: number } {
  const p = Math.max(0, position);
  const n = Math.floor(p);
  const f = p - n;
  const from = n % 2 === 0 ? -1 : 1;
  const side = from * (1 - 2 * smoothstep(0.38, 0.62, f));
  const beam = 1 - smoothstep(0.2, 0.38, f) + smoothstep(0.62, 0.8, f);
  return { side, beam: clamp(beam) };
}

/** The parts of a screenshot the beam picks out in turn (fractions of its width and height). */
const BEAM_SPOTS = [
  { x: 0.32, y: 0.36 },
  { x: 0.7, y: 0.42 },
  { x: 0.6, y: 0.7 },
  { x: 0.28, y: 0.66 },
];

/**
 * Where the beam's spot is on a screenshot `t` seconds in: it holds on one
 * part for `hold` seconds, then jumps to the next (`step` counts the jumps,
 * so the beam can flicker on afresh at each one), and comes round again.
 */
export function beamSpot(t: number, hold: number): { x: number; y: number; step: number } {
  const step = Math.max(0, Math.floor(t / hold));
  const spot = BEAM_SPOTS[step % BEAM_SPOTS.length]!;
  return { ...spot, step };
}

/** Brightness steps of the beam flickering on (each FLICKER_STEP seconds), then steady. */
const FLICKER = [0.35, 1, 0.12, 0.85, 0.3, 1];
const FLICKER_STEP = 0.06;

/** How bright the beam is `t` seconds after it switched on: a quick torch-like flicker, then 1. */
export function beamFlicker(t: number): number {
  if (t < 0) return 0;
  return FLICKER[Math.floor(t / FLICKER_STEP)] ?? 1;
}
