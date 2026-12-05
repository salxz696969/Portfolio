import { describe, expect, it } from "vitest";
import { hexToHsl, hslToHex, shiftHex } from "@/lib/color";
import { paletteById } from "@/scene/palette";
import {
  cssSource,
  paletteSource,
  parseTuning,
  setColor,
  tunedPalette,
  tuningFrom,
} from "./paletteTuning";

describe("colour maths", () => {
  it("round-trips hex through HSL", () => {
    for (const hex of ["#040e21", "#2aa6e8", "#ffffff", "#000000", "#a3dcf7", "#ff0000"]) {
      expect(hslToHex(hexToHsl(hex))).toBe(hex);
    }
  });

  it("reads known colours", () => {
    expect(hexToHsl("#ff0000")).toEqual({ h: 0, s: 100, l: 50 });
    expect(hexToHsl("#808080").s).toBe(0);
  });

  it("wraps hue and clamps saturation and lightness", () => {
    expect(shiftHex("#ff0000", { h: 120, s: 0, l: 0 })).toBe("#00ff00");
    expect(shiftHex("#ff0000", { h: -120, s: 0, l: 0 })).toBe("#0000ff");
    expect(shiftHex("#2aa6e8", { h: 0, s: 0, l: 100 })).toBe("#ffffff");
    expect(shiftHex("#2aa6e8", { h: 0, s: -100, l: 0 })).toMatch(/^#([0-9a-f]{2})\1\1$/);
  });
});

describe("palette tuning", () => {
  const azure = paletteById("azure");

  it("leaves the palette alone with no shifts", () => {
    const tuned = tunedPalette(tuningFrom(azure));
    expect({ ...tuned, id: azure.id, label: azure.label }).toEqual(azure);
  });

  it("shifts only the colours in a set", () => {
    const tuning = tuningFrom(azure);
    tuning.shifts.background = { h: 0, s: 0, l: 10 };
    const tuned = tunedPalette(tuning);
    expect(tuned.bg).not.toBe(azure.bg);
    expect(hexToHsl(tuned.bg).l).toBeGreaterThan(hexToHsl(azure.bg).l);
    expect(tuned.accent).toBe(azure.accent);
    expect(tuned.text).toBe(azure.text);
  });

  it("shows a picked colour exactly, keeping the rest of its set as shifted", () => {
    const tuning = tuningFrom(azure);
    tuning.shifts.primary = { h: 40, s: 0, l: 0 };
    const before = tunedPalette(tuning);
    const after = tunedPalette(setColor(tuning, "accent", "#FF8800"));
    expect(after.accent).toBe("#ff8800");
    expect(after.accentDim).toBe(before.accentDim);
    expect(after.accentInk).toBe(before.accentInk);
  });

  it("restores a saved tuning and rejects broken ones", () => {
    const tuning = tuningFrom(azure);
    tuning.shifts.text = { h: 5, s: -3, l: 2 };
    expect(parseTuning(JSON.stringify(tuning))).toEqual(tuning);
    expect(parseTuning(null)).toBeNull();
    expect(parseTuning("not json")).toBeNull();
    expect(parseTuning(JSON.stringify({ base: { ...azure, bg: "navy" } }))).toBeNull();
  });

  it("writes pasteable source", () => {
    expect(paletteSource(azure)).toContain('accent: "#2aa6e8",');
    expect(cssSource(azure)).toContain("--accent-rgb: 42 166 232;");
  });
});
