"use client";

import { useState } from "react";
import type { Dictionary } from "@/i18n";
import { hexToHsl, hslToHex, isHexColor, type Hsl } from "@/lib/accent";
import { setCustomAccent } from "@/lib/theme";
import styles from "./CustomColorPicker.module.css";

const CHANNELS = [
  { name: "hue", index: 0, max: 360 },
  { name: "saturation", index: 1, max: 100 },
  { name: "lightness", index: 2, max: 100 },
] as const;

export function CustomColorPicker({
  color,
  labels,
}: {
  color: string;
  labels: Dictionary["nav"]["appearance"]["customColor"];
}) {
  const [hsl, setHsl] = useState(() => hexToHsl(color));
  const [hex, setHex] = useState(() => color.toUpperCase());
  const [hue, saturation, lightness] = CHANNELS.map(({ index, max }) => Math.round(hsl[index] * max));
  const tracks = [
    "linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)",
    `linear-gradient(to right, hsl(${hue} 0% ${lightness}%), hsl(${hue} 100% ${lightness}%))`,
    `linear-gradient(to right, #000, hsl(${hue} ${saturation}% 50%), #fff)`,
  ];

  function updateChannel(index: 0 | 1 | 2, normalized: number) {
    const next: Hsl = [...hsl];
    next[index] = normalized;
    setHsl(next);
    const newColor = hslToHex(next);
    setHex(newColor.toUpperCase());
    setCustomAccent(newColor);
  }

  return (
    <div className={styles.picker}>
      <label className={styles.hexRow}>
        <span className={styles.preview} style={{ background: color }} aria-hidden="true" />
        <span>HEX</span>
        <input
          className={styles.hex}
          type="text"
          maxLength={7}
          value={hex}
          spellCheck={false}
          autoComplete="off"
          onChange={(event) => {
            const draft = event.target.value;
            const value = draft.startsWith("#") ? draft : `#${draft}`;
            setHex(draft);
            if (isHexColor(value)) {
              setHsl(hexToHsl(value));
              setCustomAccent(value.toLowerCase());
            }
          }}
          onBlur={() => setHex(color.toUpperCase())}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
          }}
        />
      </label>
      {CHANNELS.map(({ name, index, max }) => (
        <label key={name} className={styles.channel}>
          <span>{labels[name]}</span>
          <span className={styles.slider}>
            <span className={styles.track} style={{ background: tracks[index] }} aria-hidden="true" />
            <input
              className={styles.range}
              type="range"
              max={max}
              value={Math.round(hsl[index] * max)}
              onChange={(event) => updateChannel(index, event.target.valueAsNumber / max)}
            />
          </span>
        </label>
      ))}
    </div>
  );
}
