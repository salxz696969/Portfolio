import { describe, expect, it } from "vitest";
import { distanceToRoad, joggedRoad, newRoadPoint, pathEnd, sampleRoad } from "./roadPath";

const options = { spacing: 18, count: 5, depth: 6, leadIn: 40, tail: 60 };
const road = joggedRoad(options);
const at = (s: number) => sampleRoad(road, s, newRoadPoint());
const stop = (i: number) => (i + 1) * options.spacing;

describe("joggedRoad", () => {
  it("starts at the origin running left to right", () => {
    const start = at(0);
    expect(start.x).toBeCloseTo(0, 6);
    expect(start.z).toBeCloseTo(0, 6);
    expect(start.heading).toBeCloseTo(Math.PI / 2, 6);
    expect(at(-20).x).toBeCloseTo(-20, 6);
  });

  it("puts the stops on straights, alternating back and front", () => {
    for (let i = 0; i < options.count; i++) {
      const p = at(stop(i));
      expect(p.heading).toBeCloseTo(Math.PI / 2, 6);
      expect(p.z).toBeCloseTo(i % 2 === 0 ? -options.depth : 0, 0);
    }
  });

  it("cuts across diagonally, back and to the right", () => {
    const p = at(options.spacing / 2);
    expect(p.heading).toBeCloseTo(Math.PI / 4, 6);
    expect(p.z).toBeLessThan(0);
    expect(p.z).toBeGreaterThan(-options.depth);
  });

  it("keeps samples one step of arc length apart", () => {
    for (let i = 1; i < road.x.length; i += 37) {
      const gap = Math.hypot(road.x[i]! - road.x[i - 1]!, road.z[i]! - road.z[i - 1]!);
      expect(gap).toBeCloseTo(road.step, 3);
    }
  });

  it("always moves to the right", () => {
    for (let i = 1; i < road.x.length; i++) expect(road.x[i]!).toBeGreaterThan(road.x[i - 1]!);
  });

  it("continues straight past the end", () => {
    const end = pathEnd(road);
    const last = at(end);
    const past = at(end + 10);
    expect(past.x - last.x).toBeCloseTo(10, 6);
    expect(past.z).toBeCloseTo(last.z, 6);
  });
});

describe("distanceToRoad", () => {
  it("measures sideways distance from the centreline", () => {
    expect(distanceToRoad(road, -10, 6, 1)).toBeCloseTo(6, 1);
    expect(distanceToRoad(road, -10, 0, 1)).toBeCloseTo(0, 6);
  });
});
