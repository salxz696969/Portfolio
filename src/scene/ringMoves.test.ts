import { describe, expect, it } from "vitest";
import { newRingFrame, RING_MOVES, ringMove, slidePosition, type RingShape } from "./ringMoves";

const shape: RingShape = { radius: 2.4, height: 1.32, step: Math.PI / 3, lift: 0.52 };
const TURN = Math.PI * 2;
/** An angle folded into -π..π, so a full turn compares equal to none. */
const fold = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

describe("slidePosition", () => {
  it("starts on the first panel and ends on the last", () => {
    expect(slidePosition(0, 6)).toBe(0);
    expect(slidePosition(1, 6)).toBe(5);
  });

  it("rests on a panel around each step", () => {
    const at = 2 / 5;
    expect(slidePosition(at - 0.02, 6)).toBe(2);
    expect(slidePosition(at + 0.02, 6)).toBe(2);
  });

  it("is halfway between two panels mid-slide", () => {
    expect(slidePosition(2.5 / 5, 6)).toBeCloseTo(2.5, 6);
  });

  it("never moves back while scrolling forwards", () => {
    let previous = -Infinity;
    for (let p = 0; p <= 1; p += 0.001) {
      const position = slidePosition(p, 6);
      expect(position).toBeGreaterThanOrEqual(previous);
      previous = position;
    }
  });
});

describe("ringMove", () => {
  it.each(RING_MOVES)("%s looks the same at the start and the end of a slide", (move) => {
    for (const heading of [1, -1]) {
      const start = ringMove(move, 0, heading, 0, shape, newRingFrame());
      const end = ringMove(move, 1, heading, 0, shape, newRingFrame());
      for (const key of ["x", "y", "z", "bank", "pitch", "present", "wave", "thrust", "headYaw"] as const) {
        expect(end[key]).toBeCloseTo(start[key], 6);
      }
      expect(fold(end.yaw - start.yaw)).toBeCloseTo(0, 6);
    }
  });

  it.each(RING_MOVES)("%s moves smoothly through a slide", (move) => {
    let previous = ringMove(move, 0, 1, 0, shape, newRingFrame());
    for (let f = 0.01; f <= 1.0001; f += 0.01) {
      const frame = ringMove(move, f, 1, 0, shape, newRingFrame());
      const jump = Math.hypot(frame.x - previous.x, frame.y - previous.y, frame.z - previous.z);
      expect(jump).toBeLessThan(0.4);
      expect(Math.abs(fold(frame.yaw - previous.yaw))).toBeLessThan(TURN / 15);
      previous = frame;
    }
  });
});
