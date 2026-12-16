import { describe, expect, it } from "vitest";
import { BEND_SLOW, BRIDGE_SLOW, LEAD_PACE, MAX_YAW, STOP_AFTER, STOP_BEFORE, STOP_SLOW, MIN_TILT, SHOTS, STANDARD, drivePace, leadInPace, roadSlowness, roadTurn, shotAt } from "./driveCamera";
import { newRoadPoint, pathEnd, sampleRoad } from "./roadPath";
import { MAP_STOPS, NR3_START, RIVER_EAST, RIVER_WEST, ROAD, ROUTE_START } from "./townLayout";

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
      expect(shot.far).toBeGreaterThan(0.6);
    }
  });

  it("never widens the lens, and zooms right in and far out along the way", () => {
    let closest = Infinity;
    let widest = 0;
    for (let s = ROUTE_START; s < pathEnd(ROAD); s += 2) {
      const shot = shotAt(s);
      expect(shot.zoom).toBeGreaterThanOrEqual(1);
      // How much wider than the usual view the frame is, at the car's distance.
      const frame = shot.far / shot.zoom;
      expect(frame).toBeLessThanOrEqual(1.6);
      closest = Math.min(closest, frame);
      widest = Math.max(widest, frame);
    }
    expect(closest).toBeLessThan(0.7);
    expect(widest).toBeGreaterThan(1.5);
  });

  it("slows the car into every bend, over the river and at every stop, and not on the straights", () => {
    // Twice the scrolling (half the speed) at every experience stop, through its card's stretch.
    for (const stop of MAP_STOPS.slice(1)) {
      expect(roadSlowness(ROAD, stop.s)).toBeCloseTo(1 + STOP_SLOW, 2);
      for (const ds of [-STOP_BEFORE, STOP_AFTER]) expect(roadSlowness(ROAD, stop.s + ds)).toBeGreaterThanOrEqual(1 + STOP_SLOW - 1e-9);
    }
    expect(roadSlowness(ROAD, 0)).toBeCloseTo(1, 2);
    expect(roadSlowness(ROAD, NR3_START)).toBeGreaterThan(1.5);
    expect(roadSlowness(ROAD, (RIVER_WEST + RIVER_EAST) / 2)).toBeCloseTo(1 + BRIDGE_SLOW, 2);
    let previous = roadSlowness(ROAD, ROUTE_START);
    for (let s = ROUTE_START; s < pathEnd(ROAD); s += 0.5) {
      const slow = roadSlowness(ROAD, s);
      expect(slow).toBeGreaterThanOrEqual(1);
      expect(slow).toBeLessThanOrEqual(1 + BEND_SLOW + BRIDGE_SLOW + STOP_SLOW);
      expect(Math.abs(slow - previous)).toBeLessThan(0.08);
      previous = slow;
    }
  });

  it("hurries the lead-in to the first stop and paces the stops as before", () => {
    const first = MAP_STOPS[1]!.s;
    expect(leadInPace(0)).toBeCloseTo(LEAD_PACE, 6);
    expect(leadInPace(NR3_START)).toBeCloseTo(LEAD_PACE, 6);
    expect(drivePace(ROAD, (RIVER_WEST + RIVER_EAST) / 2)).toBeCloseTo((1 + BRIDGE_SLOW) * LEAD_PACE, 2);
    for (const stop of MAP_STOPS.slice(1)) {
      for (const ds of [-STOP_BEFORE - 10, 0, STOP_AFTER]) expect(drivePace(ROAD, stop.s + ds)).toBe(roadSlowness(ROAD, stop.s + ds));
    }
    let previous = leadInPace(ROUTE_START);
    for (let s = ROUTE_START; s < first; s += 0.5) {
      const pace = leadInPace(s);
      expect(pace).toBeGreaterThanOrEqual(previous);
      expect(pace - previous).toBeLessThan(0.03);
      previous = pace;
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
