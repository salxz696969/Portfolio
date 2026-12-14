"use client";

import { useEffect, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import type { Dictionary } from "@/i18n";
import { GearSix, Moon, Sun } from "@/components/ui/icons";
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
import { Collapse } from "@/components/ui/Collapse";
import { Modal } from "@/components/overlays/Modal";
import { ACCENT_SWATCH, CUSTOM_DOT } from "./AppearancePicker";
import { CustomColorPicker } from "./CustomColorPicker";
import styles from "./Nav.module.css";

const HEADING = "mt-4 mb-2 px-1 text-[13px] font-medium text-muted";
/** A swatch: a circle ringed in the accent once picked; its tap area fills the cell. */
const SWATCH =
  "group grid h-11 cursor-pointer place-items-center rounded-full border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-accent";
const DOT =
  "relative size-7 overflow-hidden rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.12)] group-aria-pressed:outline-2 group-aria-pressed:outline-offset-2 group-aria-pressed:outline-accent";

/**
 * The phones' and tablets' settings button (a gear; up to 900px, where the
 * header keeps only the name, the terminal and the CV): it opens a centred pop-up over a
 * dimmed page, like the message form (overlays/Modal), with the language and
 * the appearance laid out in place (a dark/light switch and a row of accent
 * swatches, the custom colour editor opening below them), with no second
 * screen to step into.
 */
export function HeaderMenu({
  dict,
  language,
  className,
}: {
  dict: Dictionary;
  /** The full-width language switch (Nav.tsx). */
  language: ReactNode;
  className?: string;
}) {
  const copy = dict.nav.appearance;
  const [open, setOpen] = useState(false);
  const theme = useSyncExternalStore(subscribeTheme, currentTheme, () => "dark" as const);
  const accent = useSyncExternalStore(subscribeTheme, currentAccent, () => DEFAULT_ACCENT);
  const customColor = useSyncExternalStore(subscribeTheme, currentCustomAccent, () => undefined);

  // The page behind stays put while it is open, as for the other pop-ups (Overlays.tsx).
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    root.setAttribute("data-modal-open", "");
    return () => root.removeAttribute("data-modal-open");
  }, [open]);

  return (
    <div className={className}>
      <button
        type="button"
        className="btn btn-small btn-ghost w-8 p-0"
        aria-label={dict.nav.settings}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <GearSix className="btn-glyph" />
      </button>
      <Modal open={open} onClose={() => setOpen(false)} label={dict.nav.settings} closeLabel={dict.overlay.close}>
        <div className="px-[18px] pt-6 pb-[18px] [--appearance-fill:var(--popup)]">
          {/* Clear of the close button in the corner. */}
          <h2 className="mb-1 pr-10 text-[1.375rem] leading-(--leading-tight) font-bold tracking-[-0.01em]">
            {dict.nav.settings}
          </h2>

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
          <Collapse show={accent === "custom" && Boolean(customColor)}>
            {customColor && (
              <div className="pt-2">
                <CustomColorPicker color={customColor} labels={copy.customColor} />
              </div>
            )}
          </Collapse>
        </div>
      </Modal>
    </div>
  );
}
