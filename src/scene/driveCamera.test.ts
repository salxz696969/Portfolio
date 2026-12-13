import { describe, expect, it } from "vitest";
import { MAX_YAW, MIN_TILT, SHOTS, STANDARD, roadTurn, shotAt } from "./driveCamera";
import { newRoadPoint, pathEnd, sampleRoad } from "./roadPath";
import { MAP_STOPS, ROAD, ROUTE_START } from "./townLayout";

describe("drive camera", () => {
  it("keys its shots in driving order", () => {
    for (let i = 1; i < SHOTS.length; i++) expect(SHOTS[i]!.s).toBeGreaterThan(SHOTS[i - 1]!.s);
  });

  it("changes its angle along the road", () => {
    const yaws = new Set<number>();
    const tilts = new Set<number>();
    for (const shot of SHOTS) {
      yaws.add(shot.yaw);
      tilts.add(shot.tilt);
    }
    expect(yaws.size).toBeGreaterThan(4);
    expect(tilts.size).toBeGreaterThan(4);
  });

  it("stays on the road's right, looking down over the roadside's sight line", () => {
    for (let s = ROUTE_START; s < pathEnd(ROAD); s += 2) {
      const shot = shotAt(s);
      expect(Math.abs(shot.yaw)).toBeLessThanOrEqual(MAX_YAW);
      expect(shot.tilt).toBeGreaterThanOrEqual(MIN_TILT);
      expect(shot.far).toBeGreaterThan(0.7);
    }
  });

  it("never widens the lens, and pulls back only with a longer one", () => {
    for (let s = ROUTE_START; s < pathEnd(ROAD); s += 2) {
      const shot = shotAt(s);
      expect(shot.zoom).toBeGreaterThanOrEqual(1);
      // How much wider than the usual view the frame is, at the car's distance: no wider than before.
      expect(shot.far / shot.zoom).toBeLessThanOrEqual(1.2);
    }
  });

  it("shows every stop from the usual angle", () => {
    for (const stop of MAP_STOPS.slice(1)) {
      for (const ds of [-15, -1, 5]) expect(shotAt(stop.s + ds)).toEqual(STANDARD);
    }
  });

  it("eases between shots without jumps", () => {
    let previous = shotAt(ROUTE_START);
    for (let s = ROUTE_START; s < pathEnd(ROAD); s += 0.5) {
      const shot = shotAt(s);
      expect(Math.abs(shot.yaw - previous.yaw)).toBeLessThan(0.05);
      expect(Math.abs(shot.tilt - previous.tilt)).toBeLessThan(0.05);
      expect(Math.abs(shot.far - previous.far)).toBeLessThan(0.05);
      expect(Math.abs(shot.zoom - previous.zoom)).toBeLessThan(0.05);
      previous = shot;
    }
  });

  it("turns with the road smoothly, and settles on each straight", () => {
    let previous = roadTurn(ROAD, ROUTE_START);
    for (let s = ROUTE_START; s < pathEnd(ROAD); s += 0.5) {
      const turn = roadTurn(ROAD, s);
      expect(Math.abs(turn - previous)).toBeLessThan(0.05);
      previous = turn;
    }
    const point = newRoadPoint();
    for (const stop of MAP_STOPS) {
      expect(roadTurn(ROAD, stop.s)).toBeCloseTo(sampleRoad(ROAD, stop.s, point).heading, 2);
    }
  });
});
