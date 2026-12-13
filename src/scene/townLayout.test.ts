import { describe, expect, it } from "vitest";
import { CROSS_STREETS, cityBlocks, overlapsCityStreet } from "./cityBlocks";
import {
  BRIDGE_EAST,
  BRIDGE_WEST,
  CITY_END,
  CITY_START,
  CORNER_RADIUS,
  MAP_STOPS,
  PAVEMENT,
  RIVER_EAST,
  RIVER_WEST,
  ROUTE,
  ROUTE_START,
  STREET,
  overRiver,
  roadGrade,
  roadHeight,
  zoneAt,
} from "./townLayout";
import { cornerRoad, distanceToRoad, nearestDistance, newRoadPoint, pathEnd, sampleRoad } from "./roadPath";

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

  it("drives through 70 units of countryside before reaching Phnom Penh", () => {
    const cityDistance = nearestDistance(road, CITY_START, 0);
    expect(cityDistance).toBeCloseTo(70, 6);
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
  it("keeps the city drive short", () => {
    expect(nearestDistance(road, CITY_END, 0) - nearestDistance(road, CITY_START, 0)).toBeCloseTo(50, 6);
  });

  it("leaves home in the country and reaches the school outside the city", () => {
    const [home, school] = MAP_STOPS;
    expect(zoneAt(home!.x)).toBe("country");
    expect(zoneAt(school!.x)).toBe("outskirts");
    const between = Array.from({ length: 20 }, (_, i) => zoneAt(home!.x + ((school!.x - home!.x) * i) / 19));
    expect(between).toContain("city");
  });
});

describe("river", () => {
  const point = newRoadPoint();

  it("lies between the city and the school", () => {
    expect(RIVER_WEST).toBeGreaterThan(CITY_END);
    expect(RIVER_EAST).toBeLessThan(MAP_STOPS[1]!.x);
    for (const stop of MAP_STOPS) expect(overRiver(stop.x, 16)).toBe(false);
  });

  it("is crossed on a straight bridge, clear of the corners", () => {
    const west = nearestDistance(road, RIVER_WEST, 0);
    const east = nearestDistance(road, RIVER_EAST, 0);
    expect(east - west).toBeCloseTo(RIVER_EAST - RIVER_WEST, 6);
    for (let s = west - 3; s <= east + 3; s += 1) {
      sampleRoad(road, s, point);
      expect(point.heading).toBeCloseTo(Math.PI / 2, 6);
      expect(point.z).toBeCloseTo(0, 6);
    }
  });

  it("carries the road up over the water and back down on the same straight", () => {
    expect(roadHeight(BRIDGE_WEST)).toBe(0);
    expect(roadHeight(BRIDGE_EAST)).toBe(0);
    expect(roadHeight(RIVER_WEST)).toBeGreaterThan(4);
    // Level across the water: it climbs only on the west ramp and only falls on the east one.
    expect(roadHeight((RIVER_WEST + RIVER_EAST) / 2)).toBe(roadHeight(RIVER_WEST));
    for (let x = BRIDGE_WEST; x < BRIDGE_EAST; x += 0.25) {
      const grade = roadGrade(x);
      if (x < RIVER_WEST) expect(grade).toBeGreaterThanOrEqual(0);
      else if (x > RIVER_EAST) expect(grade).toBeLessThanOrEqual(0);
      else expect(grade).toBeCloseTo(0, 2);
    }
    // Every height off the bridge is 0, and the bridge's ramps lie on the eastbound straight.
    for (let s = ROUTE_START; s < pathEnd(road); s += 0.5) {
      sampleRoad(road, s, point);
      if (roadHeight(point.x) > 0) {
        expect(point.heading).toBeCloseTo(Math.PI / 2, 6);
        expect(point.z).toBeCloseTo(0, 6);
      }
    }
    // A gentle climb, without a kink.
    let previous = roadGrade(BRIDGE_WEST);
    for (let x = BRIDGE_WEST; x <= BRIDGE_EAST; x += 0.25) {
      expect(Math.abs(roadGrade(x))).toBeLessThan(0.35);
      expect(Math.abs(roadGrade(x) - previous)).toBeLessThan(0.02);
      previous = roadGrade(x);
    }
  });

  it("crosses the road only once", () => {
    let crossings = 0;
    let before = false;
    for (let s = ROUTE_START; s < pathEnd(road); s += 2) {
      sampleRoad(road, s, point);
      const now = overRiver(point.x, STREET / 2 + PAVEMENT);
      if (now && !before) crossings++;
      before = now;
    }
    expect(crossings).toBe(1);
  });
});

describe("city street clearance", () => {
  it("covers each side-street intersection with one asphalt surface", () => {
    const asphalt: { x: number; z: number; width: number; depth: number }[] = [];
    cityBlocks((x, _y, z, width, _height, depth, color) => {
      if (color === 0x50555e) asphalt.push({ x, z, width, depth });
    });
    expect(CROSS_STREETS.length).toBeGreaterThan(0);
    for (const x of CROSS_STREETS) {
      expect(x).toBeGreaterThan(CITY_START);
      expect(x).toBeLessThan(CITY_END);
      for (const z of [-23, -44]) {
        expect(asphalt.filter((road) => Math.abs(road.x - x) < road.width / 2 && Math.abs(road.z - z) < road.depth / 2)).toHaveLength(1);
      }
    }
  });

  it("keeps objects placed from the main route out of side streets and crossings", () => {
    const sideStreet = CROSS_STREETS.at(-1)!;
    const radius = 1.4;
    expect(distanceToRoad(road, sideStreet, -12)).toBeGreaterThan(10);
    expect(overlapsCityStreet(sideStreet, -12, radius)).toBe(true);
    expect(overlapsCityStreet(sideStreet + 4, -12, radius)).toBe(true);
    expect(overlapsCityStreet(sideStreet + 6, -12, radius)).toBe(false);
    expect(overlapsCityStreet(sideStreet + 6, -44, radius)).toBe(true);
  });
});
