import { describe, expect, it } from "vitest";
import { projectOffset, railPosition } from "./projectRail";

describe("railPosition", () => {
  it("starts on the first project and ends on the last", () => {
    expect(railPosition(0, 4)).toBe(0);
    expect(railPosition(1, 4)).toBe(3);
  });

  it("moves at a steady pace, without stopping on a project", () => {
    expect(railPosition(0.25, 5)).toBeCloseTo(1);
    expect(railPosition(0.3, 5)).toBeCloseTo(1.2);
    expect(railPosition(0.35, 5)).toBeCloseTo(1.4);
  });

  it("clamps outside the pin", () => {
    expect(railPosition(-0.5, 4)).toBe(0);
    expect(railPosition(1.5, 4)).toBe(3);
  });

  it("copes with a single project", () => {
    expect(railPosition(0.7, 1)).toBe(0);
  });
});

describe("projectOffset", () => {
  it("is 0 at the front and clamps to ±2", () => {
    expect(projectOffset(2, 2)).toBe(0);
    expect(projectOffset(0, 1)).toBe(1);
    expect(projectOffset(0, 5)).toBe(2);
    expect(projectOffset(5, 0)).toBe(-2);
    expect(projectOffset(1.25, 1)).toBeCloseTo(-0.25);
  });
});
