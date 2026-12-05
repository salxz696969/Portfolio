import { describe, expect, it } from "vitest";
import { mixHex, rainbowAt } from "./ringFinish";

describe("mixHex", () => {
  it("blends two colours", () => {
    expect(mixHex("#000000", "#ffffff", 0)).toBe("#000000");
    expect(mixHex("#000000", "#ffffff", 1)).toBe("#ffffff");
    expect(mixHex("#000000", "#ff0080", 0.5)).toBe("#800040");
  });
});

describe("rainbowAt", () => {
  const stops = ["#ff0000", "#00ff00", "#0000ff", "#ffffff"];

  it("hits each stop at even spacing", () => {
    expect(rainbowAt(0, stops)).toBe("#ff0000");
    expect(rainbowAt(0.25, stops)).toBe("#00ff00");
    expect(rainbowAt(0.5, stops)).toBe("#0000ff");
    expect(rainbowAt(0.75, stops)).toBe("#ffffff");
  });

  it("blends the last stop back into the first, so the ring has no seam", () => {
    expect(rainbowAt(0.875, stops)).toBe("#ff8080");
    expect(rainbowAt(1, stops)).toBe(rainbowAt(0, stops));
  });

  it("wraps outside 0..1", () => {
    expect(rainbowAt(-0.75, stops)).toBe(rainbowAt(0.25, stops));
    expect(rainbowAt(2.5, stops)).toBe(rainbowAt(0.5, stops));
  });
});
