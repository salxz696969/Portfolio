"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import type { Dictionary } from "@/i18n";
import { Moon, Palette, Sun } from "@/components/ui/icons";
import {
  ACCENTS,
  currentAccent,
  currentTheme,
  DEFAULT_ACCENT,
  setAccent,
  setTheme,
  subscribeTheme,
  type Accent,
} from "@/lib/theme";
import styles from "./AppearancePicker.module.css";

/** Each accent's swatch: a mid shade of it, between its dark- and light-mode colours (globals.css, html[data-accent]). */
const ACCENT_SWATCH: Record<Accent, string> = {
  emerald: "#047857",
  lagoon: "#0891b2",
  azure: "#0a74d1",
  indigo: "#4f46e5",
  amethyst: "#9333ea",
  fuchsia: "#c026d3",
  sakura: "#db2777",
  rose: "#e11d48",
  ruby: "#b91c1c",
  tangerine: "#ea580c",
  gold: "#ca8a04",
  chartreuse: "#65a30d",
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
          </div>
        </div>
      )}
    </div>
  );
}
