// What the robot does on the tech-stack ring. Pure maths (no three.js), so it is unit-tested.
import { arc, clamp, easeInOutCubic, easeInOutSine, smoothstep } from "./math";

/** The robot animations to choose from while the ring slides. */
export const RING_MOVES = ["hop", "surf", "present", "push", "orbit"] as const;
export type RingMove = (typeof RING_MOVES)[number];

export const RING_MOVE_LABELS: Record<RingMove, string> = {
  hop: "Hop & spin",
  surf: "Surf the rim",
  present: "Presenter",
  push: "Push the slide",
  orbit: "Orbit",
};

export const isRingMove = (value: unknown): value is RingMove =>
  typeof value === "string" && (RING_MOVES as readonly string[]).includes(value);

/** The ring's size, in its own units. */
export interface RingShape {
  radius: number;
  height: number;
  /** Angle between two panels. */
  step: number;
  /** Height of the robot's centre above the top rim when it stands on it. */
  lift: number;
}

/**
 * The robot's pose for one frame, in the ring's own space: y up its axis,
 * z towards the viewer, the front panel's centre at x = 0. Rotations are in
 * the camera's frame: `bank` tilts the robot in the screen plane (positive
 * leans its top to the left), then `yaw` turns it (positive faces right), then
 * `pitch` nods it forwards in its own frame.
 */
export interface RingFrame {
  x: number;
  y: number;
  z: number;
  bank: number;
  yaw: number;
  pitch: number;
  /** Robot body-language weights, 0..1. */
  present: number;
  wave: number;
  thrust: number;
  headYaw: number;
}

export const newRingFrame = (): RingFrame => ({
  x: 0,
  y: 0,
  z: 0,
  bank: 0,
  yaw: 0,
  pitch: 0,
  present: 0,
  wave: 0,
  thrust: 0.42,
  headYaw: 0,
});

/**
 * The ring position, in panels (0 … count - 1), for a scroll progress of 0..1.
 * It rests on each panel for `hold` of the scroll at both ends of a slide and
 * eases between them, like a slideshow.
 */
export function slidePosition(progress: number, count: number, hold = 0.2): number {
  const slides = count - 1;
  if (slides < 1) return 0;
  const scaled = clamp(progress) * slides;
  const index = Math.min(slides - 1, Math.floor(scaled));
  const t = scaled - index;
  return index + easeInOutCubic((t - hold) / (1 - 2 * hold));
}

/**
 * Fills `out` with the robot's pose. `slide` is how far the current slide has
 * gone (0 = resting on a panel, 1 = the next panel has arrived; every move
 * looks the same at 0 and 1, so the poses join up from one slide to the next).
 * `heading` is +1 while the panels move left (scrolling down) and -1 while they
 * move right.
 */
export function ringMove(
  move: RingMove,
  slide: number,
  heading: number,
  time: number,
  shape: RingShape,
  out: RingFrame,
): RingFrame {
  const f = clamp(slide);
  const m = arc(f);
  const { radius: R, height: H, step, lift } = shape;
  const top = H / 2 + lift;
  Object.assign(out, newRingFrame());

  switch (move) {
    // Stands on the top rim and, as the ring slides, jumps up and spins round
    // once, landing as the next panel settles.
    case "hop": {
      out.y = top + 1.5 * 4 * f * (1 - f);
      out.z = R;
      out.yaw = -Math.PI * 2 * easeInOutCubic(f);
      out.pitch = -0.25 * m;
      out.present = 0.7 * m;
      out.thrust = 0.45 + 0.55 * m;
      break;
    }

    // Rides the top rim like a board: turns side-on, leans back against the
    // slide, arms out for balance, and is carried a little way before it drifts
    // back to the middle.
    case "surf": {
      out.x = -0.45 * m * heading;
      out.y = top - 0.06 * m + 0.05 * Math.sin(time * 5) * m;
      out.z = R;
      out.yaw = -1.1 * m * heading;
      out.bank = -0.3 * m * heading;
      out.present = 0.9 * m;
      out.thrust = 0.35;
      break;
    }

    // Hovers in front of the ring's right side, pointing at the panel. On each
    // slide it hops and raises its arm as if clicking to the next one.
    case "present": {
      const side = 0.78;
      out.x = side * R;
      out.y = 0.25 * m + 0.04 * Math.sin(time * 1.7);
      out.z = R * Math.sqrt(1 - side * side) + 0.55;
      out.yaw = -0.7;
      out.present = 1 - m;
      out.wave = m;
      out.headYaw = -0.35 * m;
      out.thrust = 0.4 + 0.3 * m;
      break;
    }

    // Stands at the right edge of the front panel and pushes it across, glued
    // to its edge, then flies back over the top for the next one.
    case "push": {
      const rest = step / 2 + 0.14;
      const back = smoothstep(0.6, 1, f);
      const angle = rest - step * f * (1 - back);
      const flight = arc(back);
      const r = R + 0.32 + 0.5 * flight;
      out.x = r * Math.sin(angle);
      out.y = -0.05 + 0.9 * flight;
      out.z = r * Math.cos(angle);
      const pushing = smoothstep(0, 0.1, f) * (1 - smoothstep(0.55, 0.68, f));
      const turnedBack = smoothstep(0.58, 0.7, f) * (1 - smoothstep(0.88, 1, f));
      out.yaw = -0.9 + 1.9 * turnedBack;
      out.bank = 0.3 * pushing;
      out.pitch = 0.2 * pushing;
      out.present = 1 - turnedBack;
      out.thrust = 0.4 + 0.6 * turnedBack;
      break;
    }

    // Flies once round the ring with the panels on every slide, banking
    // through the turn, and lands back on the top rim.
    case "orbit": {
      const angle = -Math.PI * 2 * easeInOutSine(f);
      const r = R + 0.75 * m;
      out.x = r * Math.sin(angle);
      out.y = top + 0.2 * m;
      out.z = r * Math.cos(angle);
      const turnIn = smoothstep(0, 0.12, f) * (1 - smoothstep(0.88, 1, f));
      out.yaw = angle - (Math.PI / 2) * turnIn;
      out.pitch = 0.3 * m;
      out.thrust = 0.5 + 0.5 * m;
      break;
    }
  }
  return out;
}
