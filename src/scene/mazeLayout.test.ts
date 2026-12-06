import { describe, expect, it } from "vitest";
import {
  BLOCK,
  CORNER_RADIUS,
  GRID_X0,
  GRID_Z0,
  MAP_STOPS,
  ROUTE,
  ROUTE_START,
  blockAt,
  mazeBlocks,
  onRoute,
} from "./mazeLayout";
import { cornerRoad, distanceToRoad, nearestDistance } from "./roadPath";

const road = cornerRoad({ points: ROUTE, radius: CORNER_RADIUS, startDistance: ROUTE_START });
const blocks = mazeBlocks();

describe("route", () => {
  it("runs along the street grid", () => {
    for (const point of ROUTE) {
      expect(Math.abs((point.x - GRID_X0) % BLOCK)).toBe(0);
      expect(Math.abs((point.z - GRID_Z0) % BLOCK)).toBe(0);
    }
  });

  it("starts at home, at distance 0", () => {
    const home = MAP_STOPS[0]!;
    expect(home.kind).toBe("home");
    expect(nearestDistance(road, home.x, home.z)).toBeCloseTo(0, 6);
  });

  it("passes every stop in order", () => {
    let previous = -Infinity;
    for (const stop of MAP_STOPS) {
      expect(distanceToRoad(road, stop.x, stop.z, 1)).toBeLessThan(0.3);
      const s = nearestDistance(road, stop.x, stop.z);
      expect(s).toBeGreaterThan(previous);
      previous = s;
    }
  });
});

describe("mazeBlocks", () => {
  it("never closes a street the route uses", () => {
    for (const block of blocks) {
      const half = BLOCK / 2;
      if (block.open.east) {
        const x = block.x + half;
        expect(onRoute(x, block.z - half, x, block.z + half)).toBe(false);
      }
      if (block.open.south) {
        const z = block.z + half;
        expect(onRoute(block.x - half, z, block.x + half, z)).toBe(false);
      }
    }
  });

  it("closes some streets, and joins both blocks either side", () => {
    expect(blocks.some((b) => b.open.east)).toBe(true);
    expect(blocks.some((b) => b.open.south)).toBe(true);
    for (const block of blocks) {
      if (block.open.east) expect(blockAt(blocks, block.x + BLOCK, block.z)?.open.west).toBe(true);
      if (block.open.south) expect(blockAt(blocks, block.x, block.z + BLOCK)?.open.north).toBe(true);
    }
  });

  it("gives each landmark its own block", () => {
    const used = MAP_STOPS.map((stop) => {
      const heading = nearestHeading(stop.x, stop.z);
      // Right of the direction of travel is (cos h, sin h).
      const x = stop.x + Math.cos(heading) * stop.side * BLOCK * 0.25;
      const z = stop.z + Math.sin(heading) * stop.side * BLOCK * 0.25;
      return blockAt(blocks, x, z);
    });
    expect(used.every(Boolean)).toBe(true);
    expect(new Set(used).size).toBe(used.length);
  });

  it("is the same on every visit", () => {
    expect(mazeBlocks()).toEqual(blocks);
  });
});

function nearestHeading(x: number, z: number) {
  const s = nearestDistance(road, x, z);
  return road.heading[Math.round((s - road.start) / road.step)]!;
}
