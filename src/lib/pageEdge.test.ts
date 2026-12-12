import { describe, expect, it } from "vitest";
import { cssColorToHex, themeColorBoot } from "./pageEdge";

describe("cssColorToHex", () => {
  it("reads rgb() and rgba()", () => {
    expect(cssColorToHex("rgb(9, 10, 11)")).toBe("#090a0b");
    expect(cssColorToHex("rgba(255, 128, 0, 0.5)")).toBe("#ff8000");
  });

  it("reads color(srgb …), which color-mix() computes to", () => {
    expect(cssColorToHex("color(srgb 0.0352941 0.0392157 0.0431373)")).toBe("#090a0b");
    expect(cssColorToHex("color(srgb 1 0.5 1.2e-05)")).toBe("#ff8000");
  });

  it("falls back to black on anything else", () => {
    expect(cssColorToHex("transparent")).toBe("#000000");
  });
});

describe("themeColorBoot", () => {
  it("is valid script", () => {
    expect(() => new Function(themeColorBoot)).not.toThrow();
  });
});
