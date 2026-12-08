"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import styles from "./GlassTuner.module.css";

const DEFAULT_STRENGTH = 100;
const STRENGTH_PROPERTY = "--glass-strength";

/** Add ?glass to the development URL to preview different glass strengths. */
export function GlassTuner() {
  const search = useSearchParams();
  return search.has("glass") ? <GlassControls /> : null;
}

function GlassControls() {
  const [strength, setStrength] = useState(DEFAULT_STRENGTH);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty(STRENGTH_PROPERTY, String(strength / 100));
    return () => {
      root.style.removeProperty(STRENGTH_PROPERTY);
    };
  }, [strength]);

  return (
    <aside className={styles.panel} aria-label="Glass preview controls">
      <div className={styles.heading}>
        <label htmlFor="glass-strength">Frosted glass</label>
        <output htmlFor="glass-strength">{strength}%</output>
      </div>
      <input
        className={styles.range}
        id="glass-strength"
        type="range"
        min="0"
        max="100"
        value={strength}
        onChange={(event) => setStrength(event.currentTarget.valueAsNumber)}
      />
      <div className={styles.actions}>
        <span>Clearer at lower values</span>
        <button className="btn btn-small btn-ghost" type="button" onClick={() => setStrength(DEFAULT_STRENGTH)}>
          Reset
        </button>
      </div>
    </aside>
  );
}
