import { describe, expect, it } from "vitest";
import { DRIVE_CLEAR, DRIVE_START, advanceTraffic, distanceAt, planDrive, progressAt, progressAtStop, sampleDrive, waitingTrafficDistance } from "./drivePath";
import { newRoadPoint } from "./roadPath";
import { DRIVE_LANE, HOME_GARAGE, PAVEMENT, ROAD, STREET } from "./townLayout";

const plan = planDrive({ signs: [16, 32, 48, 64, 80], lookAhead: 4, tail: 12 });

describe("planDrive", () => {
  it("parks each landmark lookAhead units in front of the car", () => {
    expect(plan.stops).toEqual([12, 28, 44, 60, 76]);
  });

  it("starts at 0 and ends tail units past the last landmark", () => {
    expect(plan.waypoints[0]).toBe(0);
    expect(plan.waypoints.at(-1)).toBe(92);
  });

  it("keeps stop progress valid when the drive starts on the path", () => {
    const fromHome = planDrive({ signs: [16, 32], start: DRIVE_START, lookAhead: 4, tail: 12 });
    expect(distanceAt(fromHome, 0)).toBe(DRIVE_START);
    expect(distanceAt(fromHome, progressAtStop(fromHome, 0))).toBeCloseTo(12);
  });
});

describe("leaving the house", () => {
  const road = ROAD;

  it("starts fully on the front path facing the road", () => {
    const car = sampleDrive(road, DRIVE_START, newRoadPoint());
    const pavement = -STREET / 2 - PAVEMENT;
    const halfCarLength = 3.25 / 2;
    expect(car.x).toBe(0);
    expect(car.z - halfCarLength).toBeGreaterThan(pavement + HOME_GARAGE.front);
    expect(car.z + halfCarLength).toBeLessThan(pavement);
    expect(car.heading).toBe(Math.PI);
  });

  it("joins the eastbound lane before traffic starts moving", () => {
    const car = sampleDrive(road, DRIVE_CLEAR, newRoadPoint());
    expect(car.x).toBeCloseTo(DRIVE_CLEAR);
    expect(car.z).toBeCloseTo(DRIVE_LANE);
    expect(car.heading).toBeCloseTo(Math.PI / 2);
    expect(advanceTraffic(0, 0.5, DRIVE_CLEAR - 0.01)).toBe(0);
    expect(advanceTraffic(0, 0.5, DRIVE_CLEAR)).toBe(0.5);
  });

  it("keeps the crossing empty for a fresh or reversed launch", () => {
    expect(waitingTrafficDistance(0, 35, 0)).toBeCloseTo(7);
    expect(waitingTrafficDistance(-1, 35, 1)).toBeCloseTo(-7);
    expect(advanceTraffic(3, 0.5, DRIVE_CLEAR - 1)).toBe(3);
    expect(advanceTraffic(3, 0.5, DRIVE_START)).toBe(0);
  });
});

describe("a plan with slow stretches", () => {
  // Twice the scrolling between 30 and 50.
  const slowPlan = planDrive({ signs: [16, 32, 48, 64, 80], lookAhead: 4, tail: 12, slow: (s) => (s > 30 && s < 50 ? 2 : 1) });

  it("takes more scrolling for the slow stretch", () => {
    expect(slowPlan.span).toBeCloseTo(92 + 20, 6);
    expect(distanceAt(slowPlan, 0)).toBe(0);
    expect(distanceAt(slowPlan, 1)).toBeCloseTo(92, 6);
  });

  it("moves half as far for the same scroll there, and still reaches every stop", () => {
    const at = (d: number) => distanceAt(slowPlan, d / slowPlan.span);
    expect(at(20) - at(10)).toBeCloseTo(10, 6);
    expect(at(60) - at(50)).toBeCloseTo(5, 6);
    slowPlan.stops.forEach((stop, i) => expect(distanceAt(slowPlan, progressAtStop(slowPlan, i))).toBeCloseTo(stop, 6));
    expect(progressAt(slowPlan, 40)).toBeCloseTo(50 / slowPlan.span, 6);
  });

  it("always moves forwards while scrolling forwards", () => {
    let previous = -Infinity;
    for (let p = 0; p <= 1.0001; p += 0.002) {
      const d = distanceAt(slowPlan, p);
      expect(d).toBeGreaterThan(previous);
      previous = d;
    }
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
