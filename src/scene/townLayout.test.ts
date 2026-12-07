import { describe, expect, it } from "vitest";
import { cityBlocks, overlapsCityStreet } from "./cityBlocks";
import { CITY_END, CITY_START, CORNER_RADIUS, MAP_STOPS, ROUTE, ROUTE_START, STREET, zoneAt } from "./townLayout";
import { cornerRoad, distanceToRoad, nearestDistance, newRoadPoint, sampleRoad } from "./roadPath";

const road = cornerRoad({ points: ROUTE, radius: CORNER_RADIUS, startDistance: ROUTE_START });

describe("route", () => {
  it("runs east, with only right-angle jogs", () => {
    for (let i = 1; i < ROUTE.length; i++) {
      const a = ROUTE[i - 1]!;
      const b = ROUTE[i]!;
      expect(a.x === b.x || a.z === b.z).toBe(true);
      expect(b.x).toBeGreaterThanOrEqual(a.x);
    }
  });

  it("starts at home, at distance 0", () => {
    const home = MAP_STOPS[0]!;
    expect(home.kind).toBe("home");
    expect(nearestDistance(road, home.x, home.z)).toBeCloseTo(0, 6);
  });

  it("drives through 135 units of countryside before reaching Phnom Penh", () => {
    const cityDistance = nearestDistance(road, CITY_START, 0);
    expect(cityDistance).toBeCloseTo(135, 6);
    expect(zoneAt(sampleRoad(road, cityDistance - 1, newRoadPoint()).x)).toBe("country");
    expect(zoneAt(sampleRoad(road, cityDistance + 1, newRoadPoint()).x)).toBe("city");
  });

  it("passes every stop in order, each on a straight", () => {
    let previous = -Infinity;
    const point = newRoadPoint();
    for (const stop of MAP_STOPS) {
      expect(distanceToRoad(road, stop.x, stop.z, 1)).toBeLessThan(0.3);
      const s = nearestDistance(road, stop.x, stop.z);
      expect(s).toBeGreaterThan(previous);
      previous = s;
      for (const ds of [-12, 12]) {
        expect(sampleRoad(road, s + ds, point).heading).toBeCloseTo(Math.PI / 2, 6);
      }
    }
  });

  it("keeps the landmarks clear of the road elsewhere", () => {
    for (const stop of MAP_STOPS) {
      // The middle of the landmark's plot, on the north side.
      const z = stop.z - STREET / 2 - 14;
      expect(distanceToRoad(road, stop.x, z, 1)).toBeGreaterThan(12);
    }
  });
});

describe("zones", () => {
  it("limits the city drive to half of its original 155 units", () => {
    expect(nearestDistance(road, CITY_END, 0) - nearestDistance(road, CITY_START, 0)).toBeCloseTo(77.5, 6);
  });

  it("leaves home in the country and reaches the school outside the city", () => {
    const [home, school] = MAP_STOPS;
    expect(zoneAt(home!.x)).toBe("country");
    expect(zoneAt(school!.x)).toBe("outskirts");
    const between = Array.from({ length: 20 }, (_, i) => zoneAt(home!.x + ((school!.x - home!.x) * i) / 19));
    expect(between).toContain("city");
  });
});

describe("city street clearance", () => {
  it("covers each side-street intersection with one asphalt surface", () => {
    const asphalt: { x: number; z: number; width: number; depth: number }[] = [];
    cityBlocks((x, _y, z, width, _height, depth, color) => {
      if (color === 0x50555e) asphalt.push({ x, z, width, depth });
    });
    for (const fraction of [0.25, 0.5, 0.75]) {
      const x = CITY_START + (CITY_END - CITY_START) * fraction;
      for (const z of [-23, -44]) {
        expect(asphalt.filter((road) => Math.abs(road.x - x) < road.width / 2 && Math.abs(road.z - z) < road.depth / 2)).toHaveLength(1);
      }
    }
  });

  it("keeps objects placed from the main route out of side streets and crossings", () => {
    const sideStreet = CITY_START + (CITY_END - CITY_START) * 0.75;
    const radius = 1.4;
    expect(distanceToRoad(road, sideStreet, -12)).toBeGreaterThan(10);
    expect(overlapsCityStreet(sideStreet, -12, radius)).toBe(true);
    expect(overlapsCityStreet(sideStreet + 4, -12, radius)).toBe(true);
    expect(overlapsCityStreet(sideStreet + 6, -12, radius)).toBe(false);
    expect(overlapsCityStreet(sideStreet + 6, -44, radius)).toBe(true);
  });
});
