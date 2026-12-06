import { describe, expect, it } from "vitest";
import { distanceAt, planDrive, progressAtStop } from "./drivePath";

const plan = planDrive({ signs: [16, 32, 48, 64, 80], lookAhead: 4, tail: 12 });

describe("planDrive", () => {
  it("parks each landmark lookAhead units in front of the car", () => {
    expect(plan.stops).toEqual([12, 28, 44, 60, 76]);
  });

  it("starts at 0 and ends tail units past the last landmark", () => {
    expect(plan.waypoints[0]).toBe(0);
    expect(plan.waypoints.at(-1)).toBe(92);
  });
});

describe("distanceAt", () => {
  it("covers the whole route", () => {
    expect(distanceAt(plan, 0)).toBe(0);
    expect(distanceAt(plan, 1)).toBe(92);
  });

  it("reaches every stop at its scroll progress", () => {
    plan.stops.forEach((stop, i) => {
      expect(distanceAt(plan, progressAtStop(plan, i))).toBeCloseTo(stop, 6);
    });
  });

  it("keeps driving through a stop", () => {
    const at = progressAtStop(plan, 1);
    expect(distanceAt(plan, at + 0.01)).toBeGreaterThan(plan.stops[1]!);
    expect(distanceAt(plan, at - 0.01)).toBeLessThan(plan.stops[1]!);
  });

  it("always moves forwards while scrolling forwards", () => {
    let previous = -Infinity;
    for (let p = 0; p <= 1.0001; p += 0.002) {
      const d = distanceAt(plan, p);
      expect(d).toBeGreaterThan(previous);
      previous = d;
    }
  });
});
