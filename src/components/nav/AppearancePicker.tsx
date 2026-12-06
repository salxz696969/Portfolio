"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import type { Dictionary } from "@/i18n";
import { Check, Moon, Palette } from "@/components/ui/icons";
import {
  ACCENTS,
  BUBBLES,
  currentAccent,
  currentBubble,
  currentIconStyle,
  DEFAULT_BUBBLE,
  DEFAULT_ICON_STYLE,
  ICON_STYLES,
  LAYOUT_CHOICES,
  currentLayout,
  setLayout,
  type LayoutChoice,
  type LayoutOption,
  setBubble,
  setIconStyle,
  currentLightStyle,
  currentTheme,
  DEFAULT_ACCENT,
  DEFAULT_LIGHT_STYLE,
  LIGHT_STYLES,
  setAccent,
  setLightStyle,
  setTheme,
  subscribeTheme,
  type Accent,
  type LightStyle,
} from "@/lib/theme";
import styles from "./AppearancePicker.module.css";

/** Each light style's page and card colours, for its swatch (globals.css, html[data-light]). */
const STYLE_SWATCH: Record<LightStyle, [page: string, card: string]> = {
  white: ["#f5f8fc", "#ffffff"],
  mist: ["#dfe6ef", "#edf1f6"],
  paper: ["#f3eee5", "#fbf8f2"],
  gray: ["#e5e6e9", "#f7f7f8"],
  dusk: ["#c3cddb", "#d5dde8"],
  sage: ["#dfe6dc", "#eef2ec"],
  lavender: ["#e4e1ef", "#f0eef7"],
  sky: ["#d9e8f3", "#eaf3f9"],
  blush: ["#f0e2e1", "#f8efee"],
};

/** Each accent's button fill, for its swatch (globals.css, html[data-accent]). */
const ACCENT_SWATCH: Record<Accent, string> = {
  azure: "#0a74d1",
  violet: "#7c3aed",
  emerald: "#047857",
  amber: "#c2410c",
  rose: "#e11d48",
  teal: "#0f766e",
};

/** A layout choice (lib/theme.ts LAYOUT_CHOICES) as a row of named buttons. */
function LayoutGroup<C extends LayoutChoice>({
  choice,
  copy,
}: {
  choice: C;
  copy: { heading: string; options: Record<LayoutOption<C>, string> };
}) {
  const current = useSyncExternalStore(
    subscribeTheme,
    () => currentLayout(choice),
    () => LAYOUT_CHOICES[choice].options[0] as LayoutOption<C>,
  );
  return (
    <>
      <p className={styles.heading}>{copy.heading}</p>
      <div className={styles.words}>
        {(LAYOUT_CHOICES[choice].options as readonly LayoutOption<C>[]).map((option) => (
          <button
            key={option}
            type="button"
            className={styles.word}
            aria-pressed={current === option}
            onClick={() => setLayout(choice, option)}
          >
            {copy.options[option]}
          </button>
        ))}
      </div>
    </>
  );
}

/**
 * The colours button in the top bar: a small pop-up to pick dark mode or one
 * of the light mode's styles, and the accent colour. The choices are saved
 * (lib/theme.ts) and applied before paint on the next visit.
 */
export function AppearancePicker({ dict, className }: { dict: Dictionary; className?: string }) {
  const copy = dict.nav.appearance;
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const theme = useSyncExternalStore(subscribeTheme, currentTheme, () => "dark" as const);
  const light = useSyncExternalStore(subscribeTheme, currentLightStyle, () => DEFAULT_LIGHT_STYLE);
  const accent = useSyncExternalStore(subscribeTheme, currentAccent, () => DEFAULT_ACCENT);
  const bubble = useSyncExternalStore(subscribeTheme, currentBubble, () => DEFAULT_BUBBLE);
  const icons = useSyncExternalStore(subscribeTheme, currentIconStyle, () => DEFAULT_ICON_STYLE);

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
          <p className={styles.heading}>{copy.lightStyle}</p>
          <div className={styles.grid}>
            <button
              type="button"
              className={styles.choice}
              aria-pressed={theme === "dark"}
              onClick={() => setTheme("dark")}
            >
              <span className={`${styles.chip} ${styles.dark}`}>
                <Moon />
              </span>
              <span className={styles.name}>{copy.dark}</span>
            </button>
            {LIGHT_STYLES.map((style) => {
              const [page, card] = STYLE_SWATCH[style];
              const picked = theme === "light" && light === style;
              return (
                <button
                  key={style}
                  type="button"
                  className={styles.choice}
                  aria-pressed={picked}
                  onClick={() => setLightStyle(style)}
                >
                  <span className={styles.chip} style={{ background: page }}>
                    <span className={styles.card} style={{ background: card }} />
                    {picked && <Check className={styles.tick} />}
                  </span>
                  <span className={styles.name}>{copy.styles[style]}</span>
                </button>
              );
            })}
          </div>
          <p className={styles.heading}>{copy.accent}</p>
          <div className={styles.grid}>
            {ACCENTS.map((id) => (
              <button
                key={id}
                type="button"
                className={styles.choice}
                aria-pressed={accent === id}
                onClick={() => setAccent(id)}
              >
                <span className={`${styles.chip} ${styles.dot}`} style={{ background: ACCENT_SWATCH[id] }}>
                  {accent === id && <Check className={styles.tickOnColour} />}
                </span>
                <span className={styles.name}>{copy.accents[id]}</span>
              </button>
            ))}
          </div>
          <p className={styles.heading}>{copy.icons}</p>
          <div className={`${styles.grid} ${styles.grid4}`}>
            {ICON_STYLES.map((id) => (
              <button
                key={id}
                type="button"
                className={styles.choice}
                aria-pressed={icons === id}
                onClick={() => setIconStyle(id)}
              >
                <span className={`${styles.chip} ${styles.iconChip}`} data-sample={id} aria-hidden="true">
                  <Palette />
                  Aa
                </span>
                <span className={styles.name}>{copy.iconStyles[id]}</span>
              </button>
            ))}
          </div>
          <LayoutGroup choice="titles" copy={copy.layouts.titles} />
          <LayoutGroup choice="projectText" copy={copy.layouts.projectText} />
          <p className={styles.heading}>{copy.bubble}</p>
          <div className={styles.grid}>
            {BUBBLES.map((id) => (
              <button
                key={id}
                type="button"
                className={styles.choice}
                aria-pressed={bubble === id}
                onClick={() => setBubble(id)}
              >
                <span className={`${styles.chip} ${styles.bubbleChip}`} data-sample={id} aria-hidden="true">
                  Hi
                </span>
                <span className={styles.name}>{copy.bubbles[id]}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
