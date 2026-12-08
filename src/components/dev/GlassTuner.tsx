"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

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
    <aside
      className="fixed top-[calc(var(--nav-h)_+_10px)] right-4 z-[calc(var(--z-robot)_+_3)] grid w-[min(280px,100vw_-_32px)] gap-1.5 rounded-xl border border-line bg-surface p-3 text-[13px] shadow-(--shadow-panel)"
      aria-label="Glass preview controls"
    >
      <div className="flex items-center justify-between gap-2 font-semibold">
        <label htmlFor="glass-strength">Frosted glass</label>
        <output className="font-code" htmlFor="glass-strength">
          {strength}%
        </output>
      </div>
      <input
        className="m-0 w-full accent-accent"
        id="glass-strength"
        type="range"
        min="0"
        max="100"
        value={strength}
        onChange={(event) => setStrength(event.currentTarget.valueAsNumber)}
      />
      <div className="flex items-center justify-between gap-2">
        <span className="text-muted">Clearer at lower values</span>
        <button className="btn btn-small btn-ghost" type="button" onClick={() => setStrength(DEFAULT_STRENGTH)}>
          Reset
        </button>
      </div>
    </aside>
  );
}
