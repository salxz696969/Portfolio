"use client";

import { useId, useRef, useState, type PointerEvent } from "react";
import type { Dictionary } from "@/i18n";
import { cssColorToHex, hexToHsv, hsvToHex, type Hsv } from "@/lib/accent";
import { setCustomAccent } from "@/lib/theme";
import styles from "./CustomColorPicker.module.css";

const unit = (value: number) => Math.max(0, Math.min(value, 1));

const FOCUS_RING = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export function CustomColorPicker({
  color,
  labels,
}: {
  color: string;
  labels: Dictionary["nav"]["appearance"]["customColor"];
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
    <div className="grid origin-top animate-[var(--popup-enter,none)] gap-3 px-[7px] pt-2 pb-1.5">
      <div className="grid grid-cols-[44px_minmax(0,1fr)] items-center gap-2">
        <span className="size-11 rounded-xl border border-line" style={{ backgroundColor: color }} aria-hidden="true" />
        {/* The label notches the field's top border (a legend), so no fill has to hide the line on the glass. */}
        <div className="relative min-w-0">
          <input
            className={`relative h-10 w-full rounded-lg border-0 bg-transparent px-3 py-0 font-code text-[13px] leading-[normal] text-fg placeholder:text-muted ${FOCUS_RING}`}
            type="text"
            aria-label={labels.color}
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
          <fieldset
            className="pointer-events-none absolute inset-x-0 -top-1.5 bottom-0 m-0 min-w-0 rounded-lg border border-line px-2 py-0"
            aria-hidden="true"
          >
            <legend className="px-1 text-[11px] leading-3 text-muted">{labels.color}</legend>
          </fieldset>
        </div>
        {invalid && (
          <span id={errorId} className="col-start-2 text-[11px] leading-[1.25] text-muted">
            {labels.invalid}
          </span>
        )}
      </div>

      {/* Saturation across, brightness up, over the hue. */}
      <div
        className="relative aspect-[2.5] max-h-[165px] cursor-crosshair touch-none rounded-lg bg-[linear-gradient(to_top,black,transparent),linear-gradient(to_right,white,transparent)] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent"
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
          className="pointer-events-none absolute size-3.5 -translate-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgb(0_0_0/0.45)]"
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

      {/* The rainbow track is drawn behind a transparent range input. */}
      <div className="relative grid items-center before:pointer-events-none before:absolute before:inset-x-0 before:h-3 before:rounded-full before:bg-[linear-gradient(to_right,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)]">
        <input
          className={`relative m-0 h-6 w-full cursor-pointer appearance-none rounded-full border-0 bg-transparent p-0 ${styles.hue} ${FOCUS_RING}`}
          type="range"
          aria-label={labels.hue}
          max={360}
          value={Math.round(hue * 360)}
          style={{ color: hueColor }}
          onChange={(event) => updatePicker([event.currentTarget.valueAsNumber / 360, saturation, brightness])}
        />
      </div>
    </div>
  );
}
