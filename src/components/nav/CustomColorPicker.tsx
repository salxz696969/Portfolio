"use client";

import { useId, useRef, useState, type PointerEvent, type ReactNode } from "react";
import type { Dictionary } from "@/i18n";
import { cssColorToHex, hexToHsv, hsvToHex, type Hsv } from "@/lib/accent";
import { setCustomAccent } from "@/lib/theme";
import styles from "./CustomColorPicker.module.css";

const unit = (value: number) => Math.max(0, Math.min(value, 1));

export function CustomColorPicker({
  active,
  color,
  labels,
  children,
}: {
  active: boolean;
  color: string;
  labels: Dictionary["nav"]["appearance"]["customColor"];
  children: ReactNode;
}) {
  const [[hue, saturation, brightness], setHsv] = useState(() => hexToHsv(color));
  const [draft, setDraft] = useState<{ value: string; valid: boolean } | null>(null);
  const context = useRef<CanvasRenderingContext2D | null>(null);
  const errorId = useId();
  const hueColor = `hsl(${hue * 360} 100% 50%)`;
  const invalid = draft?.valid === false;

  function updatePicker(next: Hsv) {
    setHsv(next);
    setDraft(null);
    setCustomAccent(hsvToHex(next));
  }

  function updateText(value: string) {
    if (!context.current) {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1;
      context.current = canvas.getContext("2d", { willReadFrequently: true });
    }
    const hex = context.current && cssColorToHex(value, context.current);
    setDraft({ value, valid: Boolean(hex) });
    if (!hex) return;
    const [nextHue, nextSaturation, nextBrightness] = hexToHsv(hex);
    setHsv([nextSaturation === 0 ? hue : nextHue, nextSaturation, nextBrightness]);
    setCustomAccent(hex);
  }

  function updatePlane(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const nextSaturation = unit((event.clientX - rect.left) / rect.width);
    const nextBrightness = 1 - unit((event.clientY - rect.top) / rect.height);
    updatePicker([hue, nextSaturation, nextBrightness]);
  }

  return (
    <>
      {active && (
        <div className={styles.colorRow}>
          <span className={styles.preview} style={{ backgroundColor: color }} aria-hidden="true" />
          <label className={styles.field}>
            <span>{labels.color}</span>
            <input
              className={styles.colorInput}
              type="text"
              value={draft?.value ?? color.toUpperCase()}
              placeholder="#52C2FF, rgb(), hsl()…"
              spellCheck={false}
              autoComplete="off"
              aria-invalid={invalid || undefined}
              aria-describedby={invalid ? errorId : undefined}
              onChange={(event) => updateText(event.target.value)}
              onBlur={() => setDraft(null)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !invalid) event.currentTarget.blur();
              }}
            />
          </label>
          {invalid && <span id={errorId} className={styles.error}>{labels.invalid}</span>}
        </div>
      )}
      {children}
      {active && (
        <div className={styles.controls}>
          <div
            className={styles.plane}
            style={{ backgroundColor: hueColor }}
            onPointerDown={(event) => {
              if (!event.isPrimary || event.button !== 0) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              updatePlane(event);
            }}
            onPointerMove={(event) => {
              if (event.currentTarget.hasPointerCapture(event.pointerId)) updatePlane(event);
            }}
          >
            <span
              className={styles.marker}
              aria-hidden="true"
              style={{ left: `${saturation * 100}%`, top: `${(1 - brightness) * 100}%`, backgroundColor: color }}
            />
            <input
              className="sr-only"
              type="range"
              aria-label={labels.saturation}
              value={Math.round(saturation * 100)}
              onChange={(event) => updatePicker([hue, event.currentTarget.valueAsNumber / 100, brightness])}
            />
            <input
              className="sr-only"
              type="range"
              aria-label={labels.brightness}
              value={Math.round(brightness * 100)}
              onChange={(event) => updatePicker([hue, saturation, event.currentTarget.valueAsNumber / 100])}
            />
          </div>

          <div className={styles.hueControl}>
            <input
              className={styles.hue}
              type="range"
              aria-label={labels.hue}
              max={360}
              value={Math.round(hue * 360)}
              style={{ color: hueColor }}
              onChange={(event) => updatePicker([event.currentTarget.valueAsNumber / 360, saturation, brightness])}
            />
          </div>
        </div>
      )}
    </>
  );
}
