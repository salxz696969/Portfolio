import { describe, expect, it } from "vitest";
import { appearanceBoot } from "@/components/site/appearanceBoot";
import { customAccentVars, hexToHsl, hslToHex, isHexColor } from "./accent";
import { ACCENT_STORAGE_KEY, CUSTOM_ACCENT_STORAGE_KEY } from "./theme";

function restoreAccent(accent: string, saved: string | null) {
  const data = new Map([
    [ACCENT_STORAGE_KEY, accent],
    [CUSTOM_ACCENT_STORAGE_KEY, saved],
  ]);
  const vars = new Map<string, string>();
  const root = { dataset: {}, style: { setProperty: vars.set.bind(vars) } };
  const run = new Function("d", "localStorage", "matchMedia", appearanceBoot);
  run(root, { getItem: (key: string) => data.get(key) ?? null }, () => ({ matches: true }));
  return { dataset: root.dataset, vars: Object.fromEntries(vars) };
}

describe("custom accent", () => {
  const color = "#ffcc00";
  const vars = customAccentVars(color);
  const saved = JSON.stringify({ color, vars });

  it("works out the matching hex and RGB shades and keeps gray neutral", () => {
    const channels = vars["--custom-accent-rgb"].split(" ").map(Number);
    expect(vars["--custom-accent"]).toBe(`#${channels.map((n) => n.toString(16).padStart(2, "0")).join("")}`);
    expect(new Set(customAccentVars("#808080")["--custom-accent-rgb"].split(" ")).size).toBe(1);
    expect(isHexColor("#ffaa00")).toBe(true);
    expect(isHexColor("#fa0")).toBe(false);
  });

  it.each(["#0a74d1", "#ffcc00", "#808080"])("round-trips the editor's colour %s", (hex) => {
    expect(hslToHex(hexToHsl(hex))).toBe(hex);
  });

  it("restores the selected colour and all of its variables before hydration", () => {
    expect(restoreAccent("custom", saved)).toEqual({
      dataset: { theme: "light", accent: "custom", customAccent: color },
      vars,
    });
  });

  it("remembers the custom swatch while a preset is active", () => {
    expect(restoreAccent("ruby", saved).dataset).toEqual({
      theme: "light",
      accent: "ruby",
      customAccent: color,
    });
  });

  it.each([null, "{", JSON.stringify({ color, vars: {} })])(
    "keeps the default for missing, invalid or incomplete saved custom data",
    (invalid) => {
      expect(restoreAccent("custom", invalid)).toEqual({ dataset: { theme: "light" }, vars: {} });
    },
  );

  it("keeps the default when a saved preset has been removed", () => {
    expect(restoreAccent("lagoon", null)).toEqual({ dataset: { theme: "light" }, vars: {} });
  });
});
