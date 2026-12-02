// The robot's swipe on its touch screen, like scrolling on a tablet. Pure maths, unit-tested.
import { easeInOutCubic, smoothstep } from "./math";

/** Seconds for one stroke: touch down, drag across, lift, move back in the air. */
export const SWIPE_TIME = 0.95;
/** How far across the screen the finger travels (1 = to the edge). */
const REACH = 0.75;

export interface SwipeFrame {
  /** Finger across the screen, -1 (viewer's left edge) … 1 (right edge). */
  x: number;
  /** 0 = lifted … 1 = touching the screen. */
  touch: number;
}

/**
 * Where the finger is at `phase` (0..1) of a stroke. `direction` 1 drags
 * right to left (the drum turns the next group in from the right), -1 left
 * to right. A stroke starts and ends at the same spot with the finger
 * lifted, so strokes chain without a jump.
 */
export function swipeStroke(phase: number, direction: number, out: SwipeFrame = { x: 0, touch: 0 }): SwipeFrame {
  const p = phase - Math.floor(phase);
  const start = direction * REACH;
  // Down, drag, lift, then back to the start in the air.
  const drag = easeInOutCubic(smoothstep(0.1, 0.62, p));
  const back = easeInOutCubic(smoothstep(0.72, 1, p));
  out.x = start + (-2 * start) * drag + 2 * start * back;
  out.touch = smoothstep(0, 0.1, p) * (1 - smoothstep(0.62, 0.72, p));
  return out;
}
