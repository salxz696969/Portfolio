import { describe, expect, it } from "vitest";
import { swipeStroke } from "./swipe";

describe.each([1, -1])("swipeStroke (direction %s)", (direction) => {
  const at = (phase: number) => swipeStroke(phase, direction);

  it("touches down on the side the content comes from and lifts on the other", () => {
    expect(at(0).touch).toBeCloseTo(0, 9);
    expect(Math.sign(at(0).x)).toBe(direction);
    expect(at(0.3).touch).toBeCloseTo(1, 9);
    expect(Math.sign(at(0.66).x)).toBe(-direction);
  });

  it("drags the finger the way the drum turns while it is touching", () => {
    let previous = at(0.1).x;
    for (let p = 0.12; p <= 0.62; p += 0.02) {
      const x = at(p).x;
      expect((x - previous) * direction).toBeLessThanOrEqual(1e-9);
      previous = x;
    }
  });

  it("chains strokes without a jump (a bounded speed everywhere, across strokes too)", () => {
    const step = 0.002;
    let previous = at(0);
    for (let p = step; p <= 2; p += step) {
      const next = at(p);
      expect(Math.abs(next.x - previous.x) / step).toBeLessThan(30);
      expect(Math.abs(next.touch - previous.touch) / step).toBeLessThan(20);
      previous = next;
    }
  });
});
