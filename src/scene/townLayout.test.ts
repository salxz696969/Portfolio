import { describe, expect, it } from "vitest";
import { CROSS_STREETS, cityBlocks, insideCity, overlapsCityStreet } from "./cityBlocks";
import {
  BRIDGE_EAST,
  BRIDGE_WEST,
  CITY_END,
  CITY_FRAME,
  CITY_START,
  FERRY_BEAM,
  FERRY_CROSSING,
  FERRY_DOCKED,
  FERRY_LANES,
  FERRY_LENGTH,
  FERRY_RAMP,
  LANDING_SPAN,
  MAP_STOPS,
  ferryAt,
  MARKET_END,
  NR3_START,
  PAVEMENT,
  RIVER_EAST,
  RIVER_FRAME,
  RIVER_WEST,
  ROAD,
  ROUTE,
  ROUTE_START,
  RoadFrame,
  STREET,
  overRiver,
  roadGrade,
  roadHeight,
  zoneAt,
} from "./townLayout";
import { distanceToRoad, newRoadPoint, pathEnd, sampleRoad } from "./roadPath";

const road = ROAD;
const point = newRoadPoint();

/** Whether the road is straight from road distance `from` to `to`. */
function straight(from: number, to: number) {
  const heading = sampleRoad(road, from, point).heading;
  for (let s = from; s <= to; s += 0.5) {
    if (Math.abs(sampleRoad(road, s, point).heading - heading) > 1e-6) return false;
  }
  return true;
}

describe("route", () => {
  it("always runs left to right, between north-east and south", () => {
    for (let i = 1; i < ROUTE.length; i++) {
      const a = ROUTE[i - 1]!;
      const b = ROUTE[i]!;
      const heading = Math.atan2(b.x - a.x, a.z - b.z);
      expect(heading).toBeGreaterThan(Math.PI / 4);
      expect(heading).toBeLessThan((5 * Math.PI) / 4);
    }
  });

  it("starts down the lane past home, at distance 0", () => {
    const home = MAP_STOPS[0]!;
    expect(home.kind).toBe("home");
    expect(home.s).toBe(0);
    expect(home.x).toBeCloseTo(0, 6);
    expect(home.z).toBeCloseTo(0, 6);
    expect(ROUTE_START).toBeLessThan(-60);
    expect(straight(ROUTE_START, NR3_START - 8)).toBe(true);
    expect(sampleRoad(road, 0, point).heading).toBeCloseTo(Math.PI / 2, 6);
  });

  it("turns right from the lane onto National Road 3", () => {
    expect(sampleRoad(road, NR3_START + 10, point).heading).toBeGreaterThan(Math.PI / 2 + 0.3);
  });

  it("passes every stop in order, each on a straight", () => {
    let previous = -Infinity;
    for (const stop of MAP_STOPS) {
      expect(distanceToRoad(road, stop.x, stop.z, 1)).toBeLessThan(0.3);
      expect(stop.s).toBeGreaterThan(previous);
      previous = stop.s;
      expect(straight(stop.s - 12, stop.s + 12)).toBe(true);
    }
  });

  it("keeps the landmarks clear of the road elsewhere", () => {
    for (const stop of MAP_STOPS) {
      // The middle of the landmark's plot, on the left.
      sampleRoad(road, stop.s, point);
      const out = STREET / 2 + 14;
      const x = stop.x - Math.cos(point.heading) * out;
      const z = stop.z - Math.sin(point.heading) * out;
      expect(distanceToRoad(road, x, z, 1)).toBeGreaterThan(12);
    }
  });
});

describe("road frames", () => {
  it("turn a frame's local coordinates into the world and back", () => {
    const frame = new RoadFrame(CITY_START + 10);
    const world = frame.toWorld(CITY_START + 14, -6);
    const local = frame.toLocal(world.x, world.z);
    expect(local.along).toBeCloseTo(CITY_START + 14, 6);
    expect(local.right).toBeCloseTo(-6, 6);
    // Along its straight, local x is road distance.
    const ahead = frame.toWorld(CITY_START + 30, 0);
    sampleRoad(road, CITY_START + 30, point);
    expect(ahead.x).toBeCloseTo(point.x, 3);
    expect(ahead.z).toBeCloseTo(point.z, 3);
  });
});

describe("zones", () => {
  it("leaves home in Angk Ta Saom's market and drives through the rice fields to Phnom Penh", () => {
    expect(zoneAt(0)).toBe("market");
    expect(MARKET_END).toBeGreaterThan(NR3_START);
    expect(zoneAt(MARKET_END + 1)).toBe("country");
    expect(zoneAt(CITY_START - 1)).toBe("country");
    expect(zoneAt(CITY_START + 1)).toBe("city");
    expect(CITY_START - MARKET_END).toBeGreaterThan(40);
  });

  it("runs straight from the city over the bridge to CADT", () => {
    expect(straight(CITY_START - 4, MAP_STOPS[1]!.s + 12)).toBe(true);
  });

  it("keeps the city on one straight, with room for its side streets", () => {
    expect(CITY_END - CITY_START).toBe(50);
    expect(straight(CITY_START - 4, CITY_END + 4)).toBe(true);
  });

  it("reaches CADT in the outskirts, past the river", () => {
    const school = MAP_STOPS[1]!;
    expect(school.kind).toBe("school");
    expect(zoneAt(school.s)).toBe("outskirts");
    expect(school.s).toBeGreaterThan(BRIDGE_EAST);
    for (const stop of MAP_STOPS.slice(2)) expect(zoneAt(stop.s)).toBe("town");
  });
});

describe("river", () => {
  it("lies between the city and CADT", () => {
    expect(RIVER_WEST).toBeGreaterThan(CITY_END);
    expect(RIVER_EAST).toBeLessThan(MAP_STOPS[1]!.s);
    for (const stop of MAP_STOPS) expect(overRiver(stop.x, stop.z, 16)).toBe(false);
  });

  it("is crossed on a straight bridge, clear of the corners", () => {
    expect(straight(BRIDGE_WEST - 3, BRIDGE_EAST + 3)).toBe(true);
    const west = RIVER_FRAME.toWorld(RIVER_WEST, 0);
    sampleRoad(road, RIVER_WEST, point);
    expect(west.x).toBeCloseTo(point.x, 3);
    expect(west.z).toBeCloseTo(point.z, 3);
  });

  it("carries the road up over the water and back down on the same straight", () => {
    expect(roadHeight(BRIDGE_WEST)).toBe(0);
    expect(roadHeight(BRIDGE_EAST)).toBe(0);
    expect(roadHeight(RIVER_WEST)).toBeGreaterThan(4);
    expect(roadHeight((RIVER_WEST + RIVER_EAST) / 2)).toBe(roadHeight(RIVER_WEST));
    for (let s = BRIDGE_WEST; s < BRIDGE_EAST; s += 0.25) {
      const grade = roadGrade(s);
      if (s < RIVER_WEST) expect(grade).toBeGreaterThanOrEqual(0);
      else if (s > RIVER_EAST) expect(grade).toBeLessThanOrEqual(0);
      else expect(grade).toBeCloseTo(0, 2);
    }
    // A gentle climb, without a kink.
    let previous = roadGrade(BRIDGE_WEST);
    for (let s = BRIDGE_WEST; s <= BRIDGE_EAST; s += 0.25) {
      expect(Math.abs(roadGrade(s))).toBeLessThan(0.35);
      expect(Math.abs(roadGrade(s) - previous)).toBeLessThan(0.02);
      previous = roadGrade(s);
    }
  });

  it("crosses the road only once, on the bridge", () => {
    let crossings = 0;
    let before = false;
    for (let s = ROUTE_START; s < pathEnd(road); s += 1) {
      sampleRoad(road, s, point);
      const now = overRiver(point.x, point.z, STREET / 2 + PAVEMENT);
      if (now) expect(s > BRIDGE_WEST && s < BRIDGE_EAST).toBe(true);
      if (now && !before) crossings++;
      before = now;
    }
    expect(crossings).toBe(1);
  });
});

describe("ferries", () => {
  it("cross beside the bridge, clear of its deck and piers", () => {
    for (const lane of FERRY_LANES) {
      expect(Math.abs(lane)).toBeGreaterThan(STREET / 2 + PAVEMENT + 1 + FERRY_BEAM / 2 + 1);
      expect(Math.abs(lane)).toBeLessThan(40);
    }
  });

  it("stay on the water, sail smoothly, and lower a ramp only at a landing", () => {
    const state = { x: 0, west: 0, east: 0 };
    const min = RIVER_WEST + LANDING_SPAN + FERRY_LENGTH / 2;
    const max = RIVER_EAST - LANDING_SPAN - FERRY_LENGTH / 2;
    let previous = ferryAt(0, 0, { ...state }).x;
    let lowest = Infinity;
    let highest = -Infinity;
    for (let t = 0; t < 2 * (FERRY_DOCKED + FERRY_CROSSING); t += 0.05) {
      const { x, west, east } = ferryAt(t, 0, state);
      expect(x).toBeGreaterThan(min);
      expect(x).toBeLessThan(max);
      expect(Math.abs(x - previous)).toBeLessThan(0.2);
      if (west > 0) expect(x).toBeCloseTo(min + FERRY_RAMP, 6);
      if (east > 0) expect(x).toBeCloseTo(max - FERRY_RAMP, 6);
      lowest = Math.min(lowest, x);
      highest = Math.max(highest, x);
      previous = x;
    }
    // It makes the whole crossing.
    expect(highest - lowest).toBeGreaterThan(10);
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
    const at = (along: number, right: number) => CITY_FRAME.toWorld(along, right);
    const sideStreet = CROSS_STREETS.at(-1)!;
    const radius = 1.4;
    const middle = at(sideStreet, -12);
    expect(distanceToRoad(road, middle.x, middle.z)).toBeGreaterThan(10);
    expect(overlapsCityStreet(middle.x, middle.z, radius)).toBe(true);
    const near = at(sideStreet + 4, -12);
    expect(overlapsCityStreet(near.x, near.z, radius)).toBe(true);
    const clear = at(sideStreet + 6, -12);
    expect(overlapsCityStreet(clear.x, clear.z, radius)).toBe(false);
    const back = at(sideStreet + 6, -44);
    expect(overlapsCityStreet(back.x, back.z, radius)).toBe(true);
  });

  it("keeps the road outside the city's blocks clear of them", () => {
    for (let s = ROUTE_START; s < pathEnd(road); s += 1) {
      if (s > CITY_START - 12 && s < CITY_END + 12) continue;
      sampleRoad(road, s, point);
      expect(insideCity(point.x, point.z, STREET / 2 + PAVEMENT)).toBe(false);
    }
  });
});
