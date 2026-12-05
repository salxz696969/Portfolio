import { describe, expect, it } from "vitest";
import { beamFlicker, beamSpot, listPosition, railSide } from "./projectRail";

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
  it("works left of the line for even projects and right for odd ones", () => {
    expect(railSide(0)).toEqual({ side: -1, beam: 1 });
    expect(railSide(1).side).toBe(1);
    expect(railSide(2).side).toBe(-1);
    expect(railSide(1).beam).toBe(1);
  });

  it("switches the beam off to cross the line halfway between projects", () => {
    const mid = railSide(0.5);
    expect(mid.side).toBeCloseTo(0);
    expect(mid.beam).toBe(0);
    expect(railSide(1.5).side).toBeCloseTo(0);
  });

  it("holds its side with the beam on near each project", () => {
    expect(railSide(0.15)).toEqual({ side: -1, beam: 1 });
    expect(railSide(0.85).side).toBe(1);
    expect(railSide(0.85).beam).toBe(1);
  });

  it("treats positions above the list as the first project", () => {
    expect(railSide(-1)).toEqual({ side: -1, beam: 1 });
  });
});

describe("beamSpot", () => {
  it("circles inside the picture", () => {
    for (let phase = 0; phase < 7; phase += 0.5) {
      const { x, y } = beamSpot(phase);
      expect(x).toBeGreaterThan(0.15);
      expect(x).toBeLessThan(0.85);
      expect(y).toBeGreaterThan(0.2);
      expect(y).toBeLessThan(0.8);
    }
    expect(beamSpot(0)).toEqual({ x: 0.8, y: 0.5 });
  });
});

describe("beamFlicker", () => {
  it("flickers as it comes on, then stays fully on", () => {
    expect(beamFlicker(0)).toBeLessThan(1);
    expect(beamFlicker(0.15)).toBeLessThan(0.5);
    expect(beamFlicker(0.5)).toBe(1);
    expect(beamFlicker(10)).toBe(1);
  });

  it("is off before it starts", () => {
    expect(beamFlicker(-0.1)).toBe(0);
  });
});
