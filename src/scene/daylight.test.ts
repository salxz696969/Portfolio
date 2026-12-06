import { describe, expect, it } from "vitest";
import { AFTERNOON, MORNING, NIGHT, daylightAt, mixColor } from "./daylight";

const keys = [
  { at: 0, light: MORNING },
  { at: 100, light: AFTERNOON },
  { at: 200, light: NIGHT },
];

describe("mixColor", () => {
  it("blends each channel", () => {
    expect(mixColor(0x000000, 0xffffff, 0)).toBe(0x000000);
    expect(mixColor(0x000000, 0xffffff, 1)).toBe(0xffffff);
    expect(mixColor(0x000000, 0x204060, 0.5)).toBe(0x102030);
  });
});

describe("daylightAt", () => {
  it("holds the first and last light past the ends", () => {
    expect(daylightAt(keys, -50).sky).toBe(MORNING.sky);
    expect(daylightAt(keys, 500).night).toBe(1);
  });

  it("reaches each key's light at its distance", () => {
    expect(daylightAt(keys, 100).sunIntensity).toBeCloseTo(AFTERNOON.sunIntensity, 6);
    expect(daylightAt(keys, 200).sky).toBe(NIGHT.sky);
  });

  it("darkens steadily towards night", () => {
    let previous = -1;
    for (let s = 100; s <= 200; s += 5) {
      const night = daylightAt(keys, s).night;
      expect(night).toBeGreaterThanOrEqual(previous);
      previous = night;
    }
  });
});
