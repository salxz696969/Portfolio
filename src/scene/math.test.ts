import { describe, expect, it } from "vitest";
import { damp, locate, progressBetween, smoothstep, springTo } from "./math";

describe("progressBetween", () => {
  it("clamps to 0..1", () => {
    expect(progressBetween(10, 20, 5)).toBe(0);
    expect(progressBetween(10, 20, 15)).toBe(0.5);
    expect(progressBetween(10, 20, 25)).toBe(1);
  });

  it("handles a zero-length range", () => {
    expect(progressBetween(10, 10, 9)).toBe(0);
    expect(progressBetween(10, 10, 10)).toBe(1);
  });
});

describe("smoothstep", () => {
  it("eases between the edges", () => {
    expect(smoothstep(0, 1, 0)).toBe(0);
    expect(smoothstep(0, 1, 0.5)).toBe(0.5);
    expect(smoothstep(0, 1, 1)).toBe(1);
  });
});

describe("damp", () => {
  it("moves towards the target without overshooting", () => {
    const next = damp(0, 10, 8, 1 / 60);
    expect(next).toBeGreaterThan(0);
    expect(next).toBeLessThan(10);
  });

  it("is frame-rate independent", () => {
    const oneStep = damp(0, 10, 5, 0.1);
    let twoSteps = damp(0, 10, 5, 0.05);
    twoSteps = damp(twoSteps, 10, 5, 0.05);
    expect(twoSteps).toBeCloseTo(oneStep, 10);
  });
});

describe("springTo", () => {
  it("speeds up gently, slows down gently and never overshoots", () => {
    const spring = { x: 0, v: 0 };
    let previousV = 0;
    let peaked = false;
    for (let i = 0; i < 400; i++) {
      springTo(spring, 10, 3, 1 / 60);
      expect(spring.x).toBeLessThanOrEqual(10);
      expect(spring.v).toBeGreaterThanOrEqual(0);
      if (spring.v < previousV) peaked = true;
      else expect(peaked).toBe(false); // one smooth rise in speed, then one smooth fall
      previousV = spring.v;
    }
    expect(spring.x).toBeCloseTo(10, 2);
  });

  it("does not drive backwards when the target stops moving", () => {
    const spring = { x: 0, v: 0 };
    let target = 0;
    for (let i = 0; i < 120; i++) springTo(spring, (target += 0.3), 3, 1 / 60);
    let previous = spring.x;
    for (let i = 0; i < 300; i++) {
      springTo(spring, target, 3, 1 / 60);
      expect(spring.x).toBeGreaterThanOrEqual(previous - 1e-9);
      expect(spring.x).toBeLessThanOrEqual(target + 1e-9);
      previous = spring.x;
    }
  });

  it("is frame-rate independent", () => {
    const one = springTo({ x: 0, v: 0 }, 10, 3, 0.1);
    const two = springTo(springTo({ x: 0, v: 0 }, 10, 3, 0.05), 10, 3, 0.05);
    expect(two.x).toBeCloseTo(one.x, 10);
    expect(two.v).toBeCloseTo(one.v, 10);
  });
});

describe("locate", () => {
  const stops = [0, 100, 300, 600];

  it("finds the segment and progress within it", () => {
    expect(locate(stops, 50)).toEqual({ index: 0, t: 0.5 });
    expect(locate(stops, 200)).toEqual({ index: 1, t: 0.5 });
    expect(locate(stops, 450)).toEqual({ index: 2, t: 0.5 });
  });

  it("starts the next segment exactly at a stop", () => {
    expect(locate(stops, 100)).toEqual({ index: 1, t: 0 });
  });

  it("clamps before the first and after the last stop", () => {
    expect(locate(stops, -20)).toEqual({ index: 0, t: 0 });
    expect(locate(stops, 900)).toEqual({ index: 2, t: 1 });
  });

  it("copes with repeated stops (zero-length segments)", () => {
    expect(locate([0, 100, 100, 200], 100)).toEqual({ index: 2, t: 0 });
  });
});
