"use client";

import { useSyncExternalStore } from "react";
import type { Dictionary } from "@/i18n";
import { Moon, Sun } from "@/components/ui/icons";
import { currentTheme, setTheme, subscribeTheme } from "@/lib/theme";

/**
 * The light/dark button in the top bar: a sun in dark mode (to switch to
 * light), a moon in light mode. The static HTML renders the dark version;
 * React swaps it once hydrated if the page is light.
 */
export function ThemeToggle({ dict, className }: { dict: Dictionary; className?: string }) {
  const theme = useSyncExternalStore(subscribeTheme, currentTheme, () => "dark" as const);
  const next = theme === "light" ? "dark" : "light";
  const label = next === "light" ? dict.nav.toLight : dict.nav.toDark;
  return (
    <button
      type="button"
      className={`btn btn-small btn-ghost ${className ?? ""}`}
      aria-label={label}
      data-tooltip=""
      data-tooltip-side="below"
      onClick={() => setTheme(next)}
    >
      {theme === "light" ? <Moon className="btn-glyph" /> : <Sun className="btn-glyph" />}
    </button>
  );
}
