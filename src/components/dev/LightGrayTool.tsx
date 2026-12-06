"use client";

import { useId, useState } from "react";
import { currentDevLightFill, currentTheme, setDevLightFill, setTheme } from "@/lib/theme";
import styles from "./LightGrayTool.module.css";

const DEFAULT_FILL = "#dcdde0";

export function LightGrayTool() {
  const id = useId();
  const [gray, setGray] = useState(currentDevLightFill);
  const fill = gray ?? DEFAULT_FILL;

  function updateGray(next?: string) {
    setGray(next);
    setDevLightFill(next);
    if (next && currentTheme() !== "light") setTheme("light");
  }

  return (
    <details className={styles.tool}>
      <summary className={`btn btn-small ${styles.toggle}`}>Dev tools</summary>
      <div className={styles.panel}>
        <label htmlFor={id}>Light mode gray</label>
        <code aria-hidden="true">{fill.toUpperCase()}</code>
        <input
          id={id}
          type="range"
          min={192}
          max={255}
          value={Number.parseInt(fill.slice(1, 3), 16)}
          aria-valuetext={fill.toUpperCase()}
          onChange={(event) => updateGray(`#${event.currentTarget.valueAsNumber.toString(16).repeat(3)}`)}
        />
        <button type="button" className={`btn btn-small ${styles.reset}`} disabled={!gray} onClick={() => updateGray()}>
          Reset
        </button>
      </div>
    </details>
  );
}
