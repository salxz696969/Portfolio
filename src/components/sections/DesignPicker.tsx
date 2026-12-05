"use client";

import { useEffect, useSyncExternalStore } from "react";
import styles from "./DesignPicker.module.css";

/**
 * Development only, until one is chosen: switches the projects' text block
 * between the candidate designs (`data-design` on #projects, styled in
 * Projects.module.css) and remembers the choice.
 */
const DESIGNS = [
  { id: "tiles", label: "Tiles" },
  { id: "card", label: "Card" },
  { id: "minimal", label: "Minimal" },
] as const;

const KEY = "projectDesign";
const DEFAULT = DESIGNS[0].id;
const listeners = new Set<() => void>();

function read(): string {
  const saved = localStorage.getItem(KEY);
  return DESIGNS.some((d) => d.id === saved) ? saved! : DEFAULT;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function choose(design: string) {
  localStorage.setItem(KEY, design);
  listeners.forEach((listener) => listener());
}

export function DesignPicker() {
  const design = useSyncExternalStore(subscribe, read, () => DEFAULT);

  useEffect(() => {
    const section = document.getElementById("projects");
    if (!section || section.dataset.design === design) return;
    section.dataset.design = design;
    // The projects change height: have the tour measure again.
    window.dispatchEvent(new Event("resize"));
  }, [design]);

  return (
    <div className={styles.picker} role="radiogroup" aria-label="Project design">
      <span>Projects</span>
      {DESIGNS.map((d) => (
        <button
          key={d.id}
          type="button"
          role="radio"
          aria-checked={design === d.id}
          onClick={() => choose(d.id)}
        >
          {d.label}
        </button>
      ))}
    </div>
  );
}
