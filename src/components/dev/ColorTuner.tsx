"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Hsl } from "@/lib/color";
import { DEFAULT_PALETTE, PALETTES, paletteById, paletteCss, type Palette } from "@/scene/palette";
import {
  cssSource,
  NO_SHIFT,
  paletteSource,
  parseTuning,
  sceneKey,
  setColor,
  TUNING_GROUPS,
  tunedPalette,
  tuningFrom,
  type GroupId,
  type Tuning,
} from "./paletteTuning";
import styles from "./ColorTuner.module.css";

const STORAGE_KEY = "dev-palette-tuning";
/** How long the sliders must rest before the 3D scene is rebuilt in the new colours. */
const SCENE_DELAY_MS = 450;

const SLIDERS = [
  { axis: "h", label: "Hue", min: -180, max: 180, unit: "°" },
  { axis: "s", label: "Saturation", min: -60, max: 60, unit: "" },
  { axis: "l", label: "Lightness", min: -40, max: 40, unit: "" },
] as const satisfies readonly {
  axis: keyof Hsl;
  label: string;
  min: number;
  max: number;
  unit: string;
}[];

const loadTuning = (): Tuning => {
  try {
    const saved = parseTuning(localStorage.getItem(STORAGE_KEY));
    if (saved) return saved;
  } catch {
    // Storage blocked: start from the default.
  }
  return tuningFrom(paletteById(DEFAULT_PALETTE));
};

interface ColorTunerProps {
  /** Called (debounced) with the tuned palette when a colour the 3D scene uses changes. */
  onScenePalette(palette: Palette): void;
}

/**
 * Development-only panel for adjusting the site's colours live: a base palette,
 * a hue/saturation/lightness shift per colour set, and a picker per colour.
 * The page's CSS variables follow at once; the 3D scene is rebuilt once the
 * controls rest. Copy buttons give the result as palette.ts and CSS source.
 */
export function ColorTuner({ onScenePalette }: ColorTunerProps) {
  const [open, setOpen] = useState(false);
  const [tuning, setTuning] = useState(loadTuning);
  const [copied, setCopied] = useState<string | null>(null);
  const palette = useMemo(() => tunedPalette(tuning), [tuning]);
  const sentKey = useRef(sceneKey(paletteById(DEFAULT_PALETTE)));
  const onSceneRef = useRef(onScenePalette);

  useEffect(() => {
    onSceneRef.current = onScenePalette;
  }, [onScenePalette]);

  // Page colours: straight onto <html>, overriding globals.css.
  useEffect(() => {
    const root = document.documentElement;
    const vars = paletteCss(palette);
    for (const [name, value] of Object.entries(vars)) root.style.setProperty(name, value);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tuning));
    } catch {
      // Storage blocked: the tuning just won't survive a reload.
    }
  }, [palette, tuning]);

  // Scene colours: rebuilding the tour is slow, so wait until the controls rest.
  useEffect(() => {
    const key = sceneKey(palette);
    if (key === sentKey.current) return;
    const timer = window.setTimeout(() => {
      sentKey.current = key;
      onSceneRef.current(palette);
    }, SCENE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [palette]);

  const shift = (group: GroupId, axis: keyof Hsl, value: number) =>
    setTuning((t) => ({
      ...t,
      shifts: { ...t.shifts, [group]: { ...t.shifts[group], [axis]: value } },
    }));

  const copy = async (what: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
    } catch {
      console.info(text);
      setCopied(`${what} (in console)`);
    }
    window.setTimeout(() => setCopied(null), 1600);
  };

  const presetId = PALETTES.some((p) => p.id === tuning.base.id) ? tuning.base.id : "";

  return (
    <div className={styles.root} data-lenis-prevent>
      {open && (
        <section className={styles.panel} aria-label="Colour tuning">
          <header className={styles.head}>
            <strong>Colours</strong>
            <span className={styles.note}>dev only</span>
          </header>

          <label className={styles.row}>
            <span>Start from</span>
            <select
              value={presetId}
              onChange={(e) => {
                const preset = PALETTES.find((p) => p.id === e.target.value);
                if (preset) setTuning(tuningFrom(preset));
              }}
            >
              {presetId === "" && <option value="">Custom</option>}
              {PALETTES.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>

          <label className={styles.row}>
            <span>Glow</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={tuning.base.glow}
              onChange={(e) =>
                setTuning((t) => ({ ...t, base: { ...t.base, glow: Number(e.target.value) } }))
              }
            />
            <output>{tuning.base.glow.toFixed(2)}</output>
          </label>

          {TUNING_GROUPS.map((group) => {
            const groupShift = tuning.shifts[group.id];
            const shifted = groupShift.h !== 0 || groupShift.s !== 0 || groupShift.l !== 0;
            return (
              <fieldset key={group.id} className={styles.group}>
                <legend>
                  {group.label}
                  <span className={styles.swatches} aria-hidden="true">
                    {group.keys.map(([key]) => (
                      <i key={key} style={{ background: palette[key] }} />
                    ))}
                  </span>
                </legend>

                {SLIDERS.map((slider) => (
                  <label key={slider.axis} className={styles.row}>
                    <span>{slider.label}</span>
                    <input
                      type="range"
                      min={slider.min}
                      max={slider.max}
                      step={1}
                      value={groupShift[slider.axis]}
                      onChange={(e) => shift(group.id, slider.axis, Number(e.target.value))}
                      onDoubleClick={() => shift(group.id, slider.axis, 0)}
                    />
                    <output>
                      {groupShift[slider.axis] > 0 ? "+" : ""}
                      {groupShift[slider.axis]}
                      {slider.unit}
                    </output>
                  </label>
                ))}

                {group.keys.map(([key, label]) => (
                  <label key={key} className={styles.color}>
                    <input
                      type="color"
                      value={palette[key]}
                      onChange={(e) => setTuning((t) => setColor(t, key, e.target.value))}
                    />
                    <span>{label}</span>
                    <code>{palette[key]}</code>
                  </label>
                ))}

                {shifted && (
                  <button
                    type="button"
                    className={styles.link}
                    onClick={() =>
                      setTuning((t) => ({
                        ...t,
                        shifts: { ...t.shifts, [group.id]: { ...NO_SHIFT } },
                      }))
                    }
                  >
                    Reset shift
                  </button>
                )}
              </fieldset>
            );
          })}

          <footer className={styles.actions}>
            <button type="button" onClick={() => copy("palette.ts", paletteSource(palette))}>
              Copy palette.ts
            </button>
            <button type="button" onClick={() => copy("CSS", cssSource(palette))}>
              Copy CSS
            </button>
            <button
              type="button"
              onClick={() => setTuning(tuningFrom(paletteById(DEFAULT_PALETTE)))}
            >
              Reset all
            </button>
          </footer>
          {copied && <p className={styles.copied}>Copied {copied}</p>}
        </section>
      )}

      <button
        type="button"
        className={styles.toggle}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        {open ? "Close" : "Colours"}
      </button>
    </div>
  );
}
