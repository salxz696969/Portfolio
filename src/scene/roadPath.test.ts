import { describe, expect, it } from "vitest";
import { cornerRoad, easedBend, distanceToRoad, nearestDistance, newRoadPoint, pathEnd, sampleRoad } from "./roadPath";

// East 40, north 40, west 40: two right-angle corners, turning left then left.
const points = [
  { x: 0, z: 0 },
  { x: 40, z: 0 },
  { x: 40, z: -40 },
  { x: 0, z: -40 },
];
const radius = 5;
const road = cornerRoad({ points, radius, startDistance: -10 });
const at = (s: number) => sampleRoad(road, s, newRoadPoint());
/** Each corner makes the road this much shorter than the straight lines. */
const bend = easedBend(0, Math.PI / 2, radius);
const saving = 2 * bend.tangent - bend.length;

describe("cornerRoad", () => {
  it("starts at the first point, at startDistance", () => {
    const start = at(-10);
    expect(start.x).toBeCloseTo(0, 6);
    expect(start.z).toBeCloseTo(0, 6);
    expect(start.heading).toBeCloseTo(Math.PI / 2, 6);
  });

  it("runs straight between the corners", () => {
    const p = at(-10 + 20);
    expect(p.x).toBeCloseTo(20, 4);
    expect(p.z).toBeCloseTo(0, 4);
    const q = at(-10 + 40 + 20 - saving);
    expect(q.x).toBeCloseTo(40, 1);
    expect(q.z).toBeCloseTo(-20, 1);
    expect(q.heading).toBeCloseTo(0, 6);
  });

  it("turns the short way and never wraps the heading", () => {
    expect(at(pathEnd(road)).heading).toBeCloseTo(-Math.PI / 2, 6);
    for (let i = 1; i < road.heading.length; i++) {
      expect(Math.abs(road.heading[i]! - road.heading[i - 1]!)).toBeLessThan(0.1);
    }
  });

  it("ends near the last point, shortened by the rounded corners", () => {
    const end = at(pathEnd(road));
    expect(pathEnd(road) + 10).toBeCloseTo(120 - 2 * saving, 0);
    expect(end.x).toBeCloseTo(0, 0);
    expect(end.z).toBeCloseTo(-40, 0);
  });

  it("keeps samples one step of arc length apart", () => {
    for (let i = 1; i < road.x.length; i += 13) {
      const gap = Math.hypot(road.x[i]! - road.x[i - 1]!, road.z[i]! - road.z[i - 1]!);
      expect(gap).toBeCloseTo(road.step, 3);
    }
  });

  it("continues straight past the end", () => {
    const end = pathEnd(road);
    const last = at(end);
    const past = at(end + 10);
    expect(past.x - last.x).toBeCloseTo(-10, 6);
    expect(past.z).toBeCloseTo(last.z, 6);
  });
});

describe("nearestDistance", () => {
  it("finds the road distance of a point beside the road", () => {
    expect(nearestDistance(road, 20, 3)).toBeCloseTo(10, 0);
    expect(nearestDistance(road, 44, -20)).toBeCloseTo(50 - saving, 0);
  });
});

describe("distanceToRoad", () => {
  it("measures sideways distance from the centreline", () => {
    expect(distanceToRoad(road, 20, 6, 1)).toBeCloseTo(6, 1);
    expect(distanceToRoad(road, 20, 0, 1)).toBeCloseTo(0, 6);
  });
});
