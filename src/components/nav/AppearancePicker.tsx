"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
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
import { Collapse } from "@/components/ui/Collapse";
import { usePresence } from "@/components/ui/usePresence";
import { CustomColorPicker } from "./CustomColorPicker";

/** The panel's least distance from the window's edges, in px. */
const EDGE = 16;
/**
 * The pop-up under the button, aligned to its right edge (centred under the
 * button up to 900px, or when it would run off the left edge); on phones
 * across the screen under the bar.
 */
const PANEL =
  "absolute top-[calc(100%_+_8px)] right-0 max-h-[calc(100svh_-_var(--nav-h)_-_16px)] w-[288px] origin-top-right animate-[var(--popup-enter-quick,none)] data-closing:pointer-events-none data-closing:animate-[var(--popup-exit-quick,none)] overflow-y-auto rounded-xl px-3.5 pt-3.5 pb-2.5 glass [--appearance-fill:var(--bg-raise)] max-phone:fixed max-phone:top-[calc(var(--nav-h)_-_8px)] max-phone:right-3 max-phone:left-3 max-phone:w-auto max-phone:origin-top";
const HEADING = "mb-2 text-[13px] font-medium text-muted";
const GRID = "mb-3 grid gap-1.5 last:mb-1";
/** A choice: its sample over its name, filled on hover (--choice-fill). */
const CHOICE =
  "group flex cursor-pointer flex-col items-center gap-1.5 rounded-[10px] border-0 bg-[var(--choice-fill,transparent)] pt-2 pb-1.5 [font:inherit] text-fg hover:[--choice-fill:var(--glass-inset)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent";
const NAME = "leading-[1.2] text-muted group-hover:text-fg group-aria-pressed:text-fg";
/** The colour sample, ringed in the accent once picked. */
const CHIP =
  "relative grid h-7 place-items-center overflow-hidden shadow-[inset_0_0_0_1px_rgb(0_0_0/0.12)] [&_svg]:size-3.5";
const PICKED = "group-aria-pressed:outline-2 group-aria-pressed:outline-offset-2 group-aria-pressed:outline-accent";
/** Each mode's sample: the page with a gray moon or a yellow sun, not the accent. */
const MODE_CHIP = { dark: "bg-(--bg-dark) text-[#f8fafc]", light: "bg-white text-[#eab308]" } as const;
/**
 * Custom's dot: a colour wheel, and once a colour is picked that colour
 * inside a ring of the wheel (no accent ring: the fill shows it is picked).
 */
export const CUSTOM_DOT = [
  "bg-[conic-gradient(#f43f5e,#f97316,#facc15,#22c55e,#38bdf8,#6366f1,#d946ef,#f43f5e)]",
  "data-filled:after:absolute data-filled:after:inset-0.5 data-filled:after:rounded-[inherit] data-filled:after:border-2",
  "data-filled:after:border-[color:var(--choice-fill,var(--appearance-fill))] data-filled:after:bg-inherit data-filled:after:bg-clip-padding",
].join(" ");

/** Each accent's swatch: a mid shade of it, between its dark- and light-mode colours (globals.css, html[data-accent]). */
export const ACCENT_SWATCH: Record<(typeof ACCENTS)[number], string> = {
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
  const presence = usePresence(open);
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const theme = useSyncExternalStore(subscribeTheme, currentTheme, () => "dark" as const);
  const accent = useSyncExternalStore(subscribeTheme, currentAccent, () => DEFAULT_ACCENT);
  const customColor = useSyncExternalStore(subscribeTheme, currentCustomAccent, () => undefined);

  // Up to 900px the button sits too far left for a panel aligned to its right
  // edge (it crowds the window's edge and covers the name): centre the panel
  // under the button instead, kept EDGE clear of both sides of the window,
  // and let it grow from its middle. Phones place it in CSS (fixed).
  useLayoutEffect(() => {
    const el = panel.current;
    const box = root.current;
    if (!open || !el || !box) return;
    const fit = () => {
      el.style.translate = "";
      el.style.transformOrigin = "";
      if (getComputedStyle(el).position === "fixed") return;
      // Layout boxes, not the animated (scaled) one.
      const anchor = box.getBoundingClientRect();
      const width = el.offsetWidth;
      const left = anchor.right - width;
      if (left >= EDGE && !matchMedia("(max-width: 900px)").matches) return;
      const centred = anchor.left + anchor.width / 2 - width / 2;
      const target = Math.max(EDGE, Math.min(centred, window.innerWidth - EDGE - width));
      el.style.translate = `${(target - left).toFixed(1)}px 0`;
      el.style.transformOrigin = `${(anchor.left + anchor.width / 2 - target).toFixed(1)}px 0`;
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [open]);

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
    <div ref={root} className={`relative ${className ?? ""}`}>
      <button
        type="button"
        className="btn btn-small btn-ghost w-8 p-0"
        aria-label={copy.button}
        aria-expanded={open}
        aria-controls={panelId}
        data-tooltip={open ? undefined : ""}
        data-tooltip-side="below"
        onClick={() => setOpen((o) => !o)}
      >
        <Palette className="btn-glyph" />
      </button>
      {presence.mounted && (
        <div
          ref={panel}
          id={panelId}
          className={PANEL}
          role="group"
          aria-label={copy.button}
          data-closing={presence.closing || undefined}
          inert={presence.closing}
          onAnimationEnd={presence.onAnimationEnd}
        >
          <p className={HEADING}>{copy.mode}</p>
          <div className={`${GRID} grid-cols-[repeat(2,1fr)]`}>
            {(["dark", "light"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                className={`${CHOICE} px-1`}
                aria-pressed={theme === mode}
                onClick={() => setTheme(mode)}
              >
                <span className={`${CHIP} ${PICKED} w-10 rounded-lg ${MODE_CHIP[mode]}`}>
                  {mode === "dark" ? <Moon /> : <Sun />}
                </span>
                <span className={`${NAME} text-[12px]`}>{copy[mode]}</span>
              </button>
            ))}
          </div>
          {/* Three per row, with Custom after the presets. */}
          <p className={HEADING}>{copy.accent}</p>
          <div className={`${GRID} grid-cols-[repeat(3,1fr)] gap-0.5`}>
            {ACCENTS.map((id) => (
              <button
                key={id}
                type="button"
                className={`${CHOICE} px-0`}
                aria-pressed={accent === id}
                onClick={() => setAccent(id)}
              >
                <span className={`${CHIP} ${PICKED} w-7 rounded-full`} style={{ background: ACCENT_SWATCH[id] }} />
                <span className={`${NAME} text-[11px]`}>{copy.accents[id]}</span>
              </button>
            ))}
            <button
              type="button"
              className={`${CHOICE} px-0 aria-pressed:[--choice-fill:var(--glass-inset)]`}
              aria-pressed={accent === "custom"}
              onClick={() => setCustomAccent(customColor ?? ACCENT_SWATCH[DEFAULT_ACCENT])}
            >
              <span
                className={`${CHIP} w-7 rounded-full ${CUSTOM_DOT}`}
                style={{ backgroundColor: customColor }}
                data-filled={customColor ? "" : undefined}
              />
              <span className={`${NAME} text-[11px]`}>{copy.accents.custom}</span>
            </button>
          </div>
          <Collapse show={accent === "custom" && Boolean(customColor)}>
            {customColor && <CustomColorPicker color={customColor} labels={copy.customColor} />}
          </Collapse>
        </div>
      )}
    </div>
  );
}
