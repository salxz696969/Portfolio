import { describe, expect, it } from "vitest";
import { projectOffset, railPosition } from "./projectRail";

describe("railPosition", () => {
  it("starts on the first project and ends on the last", () => {
    expect(railPosition(0, 4)).toBe(0);
    expect(railPosition(1, 4)).toBe(3);
  });

  it("holds still on each project for a while", () => {
    // Project 1's slot is 0.25..0.5 of the pin; its middle sits still.
    expect(railPosition(0.375, 4)).toBeCloseTo(1);
    expect(railPosition(0.36, 4)).toBeCloseTo(1);
    expect(railPosition(0.39, 4)).toBeCloseTo(1);
  });

  it("slides between projects halfway through the boundary", () => {
    expect(railPosition(0.25, 4)).toBeCloseTo(0.5);
    expect(railPosition(0.5, 4)).toBeCloseTo(1.5);
  });

  it("never goes backwards as you scroll down", () => {
    let last = -1;
    for (let p = 0; p <= 1.0001; p += 0.01) {
      const position = railPosition(p, 5);
      expect(position).toBeGreaterThanOrEqual(last - 1e-9);
      last = position;
    }
  });

  it("copes with a single project", () => {
    expect(railPosition(0.7, 1)).toBe(0);
  });
});

describe("projectOffset", () => {
  it("is 0 at the front and clamps to ±1", () => {
    expect(projectOffset(2, 2)).toBe(0);
    expect(projectOffset(0, 3)).toBe(1);
    expect(projectOffset(3, 0)).toBe(-1);
    expect(projectOffset(1.25, 1)).toBeCloseTo(-0.25);
  });
});
