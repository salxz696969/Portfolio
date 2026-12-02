// Small, pure helpers shared by the scene. No three.js or DOM here, so they are unit-tested.

export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Where `value` sits between `a` and `b`, clamped to 0..1. */
export const progressBetween = (a: number, b: number, value: number) =>
  a === b ? (value >= b ? 1 : 0) : clamp((value - a) / (b - a));

export const smoothstep = (a: number, b: number, value: number) => {
  const t = progressBetween(a, b, value);
  return t * t * (3 - 2 * t);
};

export const easeInOutSine = (t: number) => -(Math.cos(Math.PI * clamp(t)) - 1) / 2;

export const easeInOutCubic = (t: number) => {
  const x = clamp(t);
  return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
};

export const easeOutCubic = (t: number) => 1 - (1 - clamp(t)) ** 3;

/** Overshoots a little past 1 before settling, for a pop. */
export const easeOutBack = (t: number) => {
  const x = clamp(t) - 1;
  return 1 + 2.70158 * x ** 3 + 1.70158 * x ** 2;
};

/** Moves `current` towards `target` by at most `step`. */
export const approach = (current: number, target: number, step: number) =>
  current < target ? Math.min(target, current + step) : Math.max(target, current - step);

/** 0 at the ends of a transition, 1 in the middle. */
export const arc = (t: number) => Math.sin(Math.PI * clamp(t));

/**
 * Frame-rate independent exponential smoothing towards `target`.
 * `lambda` is the response speed (higher follows faster).
 */
export const damp = (current: number, target: number, lambda: number, dt: number) =>
  lerp(current, target, 1 - Math.exp(-lambda * dt));

/** Position and velocity of something moved by `springTo`. */
export interface Spring {
  x: number;
  v: number;
}

/**
 * Moves a critically damped spring towards `target` for `dt` seconds: it
 * speeds up and slows down smoothly and, starting still, never overshoots.
 * `omega` is the response speed (higher follows faster). Exact for a target
 * that holds still during the step, so any frame rate is stable.
 */
export function springTo(spring: Spring, target: number, omega: number, dt: number) {
  const offset = spring.x - target;
  const decay = Math.exp(-omega * dt);
  const k = (spring.v + omega * offset) * dt;
  spring.x = target + (offset + k) * decay;
  spring.v = (spring.v - omega * k) * decay;
  return spring;
}

export interface Segment {
  /** Index of the stop at or before `value` (last index when past the end). */
  index: number;
  /** Progress from stop `index` to stop `index + 1`, 0..1. */
  t: number;
}

/**
 * Locates `value` in a sorted list of stops. Before the first stop it returns
 * index 0, t 0; past the last stop it returns the final segment with t 1.
 */
export function locate(stops: readonly number[], value: number): Segment {
  const last = stops.length - 1;
  if (last < 1) return { index: 0, t: 0 };
  if (value <= stops[0]!) return { index: 0, t: 0 };
  if (value >= stops[last]!) return { index: last - 1, t: 1 };
  let index = 0;
  while (index < last - 1 && value >= stops[index + 1]!) index++;
  return { index, t: progressBetween(stops[index]!, stops[index + 1]!, value) };
}
