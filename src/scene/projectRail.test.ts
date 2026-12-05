import { describe, expect, it } from "vitest";
import { listPosition, railSide } from "./projectRail";

describe("listPosition", () => {
  const centres = [100, 300, 700];

  it("is the project's index at its centre", () => {
    expect(listPosition(centres, 100)).toBe(0);
    expect(listPosition(centres, 300)).toBe(1);
    expect(listPosition(centres, 700)).toBe(2);
  });

  it("moves steadily between centres", () => {
    expect(listPosition(centres, 200)).toBeCloseTo(0.5);
    expect(listPosition(centres, 400)).toBeCloseTo(1.25);
  });

  it("clamps above the first and below the last", () => {
    expect(listPosition(centres, -50)).toBe(0);
    expect(listPosition(centres, 900)).toBe(2);
  });

  it("copes with one project or none", () => {
    expect(listPosition([40], 900)).toBe(0);
    expect(listPosition([], 900)).toBe(0);
  });
});

describe("railSide", () => {
  it("stands left of the line for even projects and right for odd ones", () => {
    expect(railSide(0)).toBe(-1);
    expect(railSide(1)).toBe(1);
    expect(railSide(2)).toBe(-1);
  });

  it("crosses the line halfway between projects", () => {
    expect(railSide(0.5)).toBeCloseTo(0);
    expect(railSide(1.5)).toBeCloseTo(0);
  });

  it("holds its side near each project", () => {
    expect(railSide(0.15)).toBe(-1);
    expect(railSide(0.85)).toBe(1);
  });

  it("treats positions above the list as the first project", () => {
    expect(railSide(-1)).toBe(-1);
  });
});
