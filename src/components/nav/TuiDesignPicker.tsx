"use client";

import { useEffect, useSyncExternalStore } from "react";
import styles from "./TuiDesignPicker.module.css";

/**
 * Development only, until the choice is made: switches where the header shows
 * the terminal-version link (`data-tui` on the header, styled in
 * Nav.module.css) and remembers the choice.
 */
const OPTIONS = [
  { id: "button", label: "Button" },
  { id: "icon", label: "Icon" },
  { id: "path", label: "Path" },
  { id: "prompt", label: "Prompt" },
] as const;

const KEY = "nav-tui";
const listeners = new Set<() => void>();

function read(): string {
  const saved = localStorage.getItem(KEY);
  return OPTIONS.some((o) => o.id === saved) ? saved! : OPTIONS[0].id;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function choose(id: string) {
  localStorage.setItem(KEY, id);
  listeners.forEach((listener) => listener());
}

export function TuiDesignPicker() {
  const value = useSyncExternalStore(subscribe, read, () => OPTIONS[0].id);

  useEffect(() => {
    const header = document.querySelector<HTMLElement>("[data-tour-nav]");
    if (header) header.dataset.tui = value;
  }, [value]);

  return (
    <div className={styles.picker} role="radiogroup" aria-label="Terminal link design">
      <span>Terminal link</span>
      {OPTIONS.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          onClick={() => choose(o.id)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
