import { describe, expect, it } from "vitest";
import { listPosition, loopOffset, railSide, spotAt } from "./projectRail";

describe("loopOffset", () => {
  it("is the plain difference when that is the short way", () => {
    expect(loopOffset(1, 5)).toBe(1);
    expect(loopOffset(-2, 5)).toBe(-2);
  });

  it("goes round the end when that is shorter", () => {
    expect(loopOffset(4, 5)).toBe(-1);
    expect(loopOffset(-4, 5)).toBe(1);
    expect(loopOffset(-3.5, 4)).toBeCloseTo(0.5);
  });

  it("copes with one picture or none", () => {
    expect(loopOffset(0, 1)).toBe(0);
    expect(loopOffset(3, 0)).toBe(0);
  });
});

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

describe("spotAt", () => {
  const spots = [
    { x: 100, y: 500 },
    { x: 900, y: 800 },
  ];
  const at = (p: number) => spotAt(spots, p, { x: 0, y: 0 });

  it("stands at a project's spot, and stays there before crossing", () => {
    expect(at(0)).toEqual({ x: 100, y: 500 });
    expect(at(0.3)).toEqual({ x: 100, y: 500 });
    expect(at(1)).toEqual({ x: 900, y: 800 });
  });

  it("crosses halfway between projects, as railSide does", () => {
    expect(at(0.5)).toEqual({ x: 500, y: 650 });
    expect(railSide(0.5)).toBeCloseTo(0);
  });

  it("stays at the ends beyond the list", () => {
    expect(at(-1)).toEqual({ x: 100, y: 500 });
    expect(at(5)).toEqual({ x: 900, y: 800 });
  });
});
