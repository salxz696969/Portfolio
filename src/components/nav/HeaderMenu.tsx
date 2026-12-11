"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import type { Dictionary } from "@/i18n";
import { DotsThree, Moon, Sun, TerminalWindow } from "@/components/ui/icons";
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
import { ACCENT_SWATCH, CUSTOM_DOT } from "./AppearancePicker";
import { CustomColorPicker } from "./CustomColorPicker";
import styles from "./Nav.module.css";

/** Across the screen under the bar, as the appearance panel is on phones. */
const PANEL =
  "fixed top-[calc(var(--nav-h)_-_8px)] right-3 left-3 max-h-[calc(100svh_-_var(--nav-h)_-_16px)] origin-top animate-[var(--popup-enter,none)] overflow-y-auto rounded-xl p-3 glass [--appearance-fill:var(--bg-raise)]";
const HEADING = "mt-3.5 mb-2 px-1 text-[13px] font-medium text-muted";
/** A swatch: a circle ringed in the accent once picked; its tap area fills the cell. */
const SWATCH =
  "group grid h-11 cursor-pointer place-items-center rounded-full border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-accent";
const DOT =
  "relative size-7 overflow-hidden rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.12)] group-aria-pressed:outline-2 group-aria-pressed:outline-offset-2 group-aria-pressed:outline-accent";

/**
 * The phones' "⋯" header button (up to 520px, where the header keeps only the
 * name and the CV): one pop-up with the terminal version, the language, and
 * the appearance laid out in place (a dark/light switch and a row of accent
 * swatches, the custom colour editor opening below them), with no second
 * screen to step into.
 */
export function HeaderMenu({
  dict,
  language,
  onTerminal,
  className,
}: {
  dict: Dictionary;
  /** The full-width language switch (Nav.tsx). */
  language: ReactNode;
  onTerminal: () => void;
  className?: string;
}) {
  const copy = dict.nav.appearance;
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const theme = useSyncExternalStore(subscribeTheme, currentTheme, () => "dark" as const);
  const accent = useSyncExternalStore(subscribeTheme, currentAccent, () => DEFAULT_ACCENT);
  const customColor = useSyncExternalStore(subscribeTheme, currentCustomAccent, () => undefined);

  // Closes on a tap outside or Escape.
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
    <div ref={root} className={`relative ${className ?? ""}`}>
      <button
        type="button"
        className="btn btn-small btn-ghost w-8 p-0"
        aria-label={dict.nav.more}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
      >
        <DotsThree className="btn-glyph" weight="bold" />
      </button>
      {open && (
        <div id={panelId} className={PANEL} role="group" aria-label={dict.nav.more}>
          <button
            type="button"
            className="flex h-11 w-full cursor-pointer items-center gap-3 rounded-[10px] border-0 bg-transparent px-2 [font:inherit] text-[15px] font-medium text-fg hover:bg-(--glass-inset)"
            onClick={() => {
              setOpen(false);
              onTerminal();
            }}
          >
            <TerminalWindow className="ico" />
            {dict.nav.tuiHint}
          </button>

          <p className={HEADING}>{dict.nav.language}</p>
          {language}

          <p className={HEADING}>{copy.mode}</p>
          <div
            className={`${styles.segmented} ${styles.wide}`}
            style={{ "--segs": 2 } as CSSProperties}
            role="group"
            aria-label={copy.mode}
            data-current={theme}
          >
            {(["dark", "light"] as const).map((mode) => (
              <button key={mode} type="button" aria-pressed={theme === mode} onClick={() => setTheme(mode)}>
                {mode === "dark" ? <Moon className="ico" /> : <Sun className="ico" />}
                {copy[mode]}
              </button>
            ))}
          </div>

          <p className={HEADING}>{copy.accent}</p>
          <div className="grid grid-cols-9 gap-0.5" role="group" aria-label={copy.accent}>
            {ACCENTS.map((id) => (
              <button
                key={id}
                type="button"
                className={SWATCH}
                aria-label={copy.accents[id]}
                aria-pressed={accent === id}
                data-tooltip=""
                onClick={() => setAccent(id)}
              >
                <span className={DOT} style={{ background: ACCENT_SWATCH[id] }} />
              </button>
            ))}
            <button
              type="button"
              className={SWATCH}
              aria-label={copy.accents.custom}
              aria-pressed={accent === "custom"}
              data-tooltip=""
              onClick={() => setCustomAccent(customColor ?? ACCENT_SWATCH[DEFAULT_ACCENT])}
            >
              <span
                className={`${DOT} ${CUSTOM_DOT}`}
                style={{ backgroundColor: customColor }}
                data-filled={customColor ? "" : undefined}
              />
            </button>
          </div>
          {accent === "custom" && customColor && (
            <div className="mt-2">
              <CustomColorPicker color={customColor} labels={copy.customColor} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
