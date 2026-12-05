"use client";

import { useEffect, useSyncExternalStore } from "react";
import styles from "./ContactDesignPicker.module.css";

/**
 * Development only, until the choice is made: switches candidate designs of
 * the contact section (`data-design` on #contact, styled in
 * Contact.module.css) and remembers the choice.
 */
const OPTIONS = [
  { id: "bento", label: "Bento" },
  { id: "list", label: "List" },
  { id: "pills", label: "Pills" },
  { id: "card", label: "Card" },
  { id: "current", label: "Current" },
] as const;

const KEY = "contact-design";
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

export function ContactDesignPicker() {
  const value = useSyncExternalStore(subscribe, read, () => OPTIONS[0].id);

  useEffect(() => {
    const section = document.getElementById("contact");
    if (!section || section.dataset.design === value) return;
    section.dataset.design = value;
    // The section changes height: have the tour measure again.
    window.dispatchEvent(new Event("resize"));
  }, [value]);

  return (
    <div className={styles.picker} role="radiogroup" aria-label="Contact design">
      <span>Contact</span>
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
