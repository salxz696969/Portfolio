import { describe, expect, it } from "vitest";
import { currentStop, distanceAt, legProgress, planDrive, progressAtStop } from "./drivePath";

const plan = planDrive({ count: 5, spacing: 16, carZ: 0, lookAhead: 4 });

describe("planDrive", () => {
  it("parks each sign lookAhead units in front of the car", () => {
    expect(plan.stops).toEqual([12, 28, 44, 60, 76]);
  });

  it("starts at 0 and ends one spacing past the last sign", () => {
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

describe("legProgress and currentStop", () => {
  it("fills each leg as the car reaches its stop", () => {
    expect(legProgress(plan, 0)).toEqual([0, 0, 0, 0, 0]);
    expect(legProgress(plan, 28)).toEqual([1, 1, 0, 0, 0]);
    expect(legProgress(plan, 36)[2]).toBeCloseTo(0.5);
  });

  it("reports the latest stop reached", () => {
    expect(currentStop(plan, 0)).toBe(-1);
    expect(currentStop(plan, 12)).toBe(0);
    expect(currentStop(plan, 50)).toBe(2);
    expect(currentStop(plan, 92)).toBe(4);
  });
});
