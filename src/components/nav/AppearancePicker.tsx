"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import type { Dictionary } from "@/i18n";
import { Moon, Palette, Sun } from "@/components/ui/icons";
import {
  ACCENTS,
  currentAccent,
  currentCustomAccent,
  currentTheme,
  DEFAULT_ACCENT,
  setAccent,
  setCustomAccent,
  setTheme,
  subscribeTheme,
} from "@/lib/theme";
import { CustomColorPicker } from "./CustomColorPicker";
import styles from "./AppearancePicker.module.css";

/** Each accent's swatch: a mid shade of it, between its dark- and light-mode colours (globals.css, html[data-accent]). */
const ACCENT_SWATCH: Record<(typeof ACCENTS)[number], string> = {
  emerald: "#047857",
  azure: "#0a74d1",
  indigo: "#4f46e5",
  fuchsia: "#c026d3",
  sakura: "#db2777",
  ruby: "#b91c1c",
  tangerine: "#ea580c",
  gold: "#ca8a04",
};

/**
 * The colours button in the top bar: a small pop-up with the site's two
 * appearance choices, dark or light mode and the accent colour. They are
 * saved (lib/theme.ts) and applied before paint on the next visit.
 */
export function AppearancePicker({ dict, className }: { dict: Dictionary; className?: string }) {
  const copy = dict.nav.appearance;
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const theme = useSyncExternalStore(subscribeTheme, currentTheme, () => "dark" as const);
  const accent = useSyncExternalStore(subscribeTheme, currentAccent, () => DEFAULT_ACCENT);
  const customColor = useSyncExternalStore(subscribeTheme, currentCustomAccent, () => undefined);

  // Closes on a click outside or Escape.
  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className={`${styles.root} ${className ?? ""}`}>
      <button
        type="button"
        className={`btn btn-small btn-ghost ${styles.trigger}`}
        aria-label={copy.button}
        aria-expanded={open}
        aria-controls={panelId}
        data-tooltip={open ? undefined : ""}
        data-tooltip-side="below"
        onClick={() => setOpen((o) => !o)}
      >
        <Palette className="btn-glyph" />
      </button>
      {open && (
        <div id={panelId} className={styles.panel} role="group" aria-label={copy.button}>
          <p className={styles.heading}>{copy.mode}</p>
          <div className={`${styles.grid} ${styles.modes}`}>
            {(["dark", "light"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                className={styles.choice}
                aria-pressed={theme === mode}
                onClick={() => setTheme(mode)}
              >
                <span className={`${styles.chip} ${styles[mode]}`}>{mode === "dark" ? <Moon /> : <Sun />}</span>
                <span className={styles.name}>{copy[mode]}</span>
              </button>
            ))}
          </div>
          <p className={styles.heading}>{copy.accent}</p>
          <CustomColorPicker
            active={accent === "custom" && Boolean(customColor)}
            color={customColor ?? ACCENT_SWATCH[DEFAULT_ACCENT]}
            labels={copy.customColor}
          >
            <div className={`${styles.grid} ${styles.accents}`}>
              {ACCENTS.map((id) => (
                <button
                  key={id}
                  type="button"
                  className={styles.choice}
                  aria-pressed={accent === id}
                  onClick={() => setAccent(id)}
                >
                  <span className={`${styles.chip} ${styles.dot}`} style={{ background: ACCENT_SWATCH[id] }} />
                  <span className={styles.name}>{copy.accents[id]}</span>
                </button>
              ))}
              <button
                type="button"
                className={styles.choice}
                aria-pressed={accent === "custom"}
                onClick={() => setCustomAccent(customColor ?? ACCENT_SWATCH[DEFAULT_ACCENT])}
              >
                <span
                  className={`${styles.chip} ${styles.dot} ${styles.customDot}`}
                  style={{ backgroundColor: customColor }}
                  data-filled={customColor ? "" : undefined}
                />
                <span className={styles.name}>{copy.accents.custom}</span>
              </button>
            </div>
          </CustomColorPicker>
        </div>
      )}
    </div>
  );
}
