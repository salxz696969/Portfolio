"use client";

import { useEffect, useSyncExternalStore } from "react";
import styles from "./DesignPicker.module.css";

/**
 * Development only, until the choices are made: switches candidate styles of
 * the projects (data attributes on #projects, styled in Projects.module.css)
 * and remembers them.
 * - tags: plain chips, tinted with each logo's colour, or solid in a deep shade of it.
 * - number: the colours of a project's number once lit.
 */
const GROUPS = [
  {
    attr: "tags",
    label: "Tags",
    options: [
      { id: "plain", label: "Plain" },
      { id: "color", label: "Tint" },
      { id: "solid", label: "Solid" },
    ],
  },
  {
    attr: "number",
    label: "Number",
    options: [
      { id: "azure", label: "Azure" },
      { id: "white", label: "White" },
      { id: "deep", label: "Deep" },
      { id: "tint", label: "Tint" },
      { id: "rim", label: "White rim" },
    ],
  },
] as const;

type Group = (typeof GROUPS)[number];

const listeners = new Set<() => void>();
const key = (group: Group) => `project-${group.attr}`;

function read(group: Group): string {
  const saved = localStorage.getItem(key(group));
  return group.options.some((o) => o.id === saved) ? saved! : group.options[0].id;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function choose(group: Group, id: string) {
  localStorage.setItem(key(group), id);
  listeners.forEach((listener) => listener());
}

function Segment({ group }: { group: Group }) {
  const value = useSyncExternalStore(
    subscribe,
    () => read(group),
    () => group.options[0].id,
  );

  useEffect(() => {
    const section = document.getElementById("projects");
    if (section) section.dataset[group.attr] = value;
  }, [group, value]);

  return (
    <div className={styles.group} role="radiogroup" aria-label={group.label}>
      <span>{group.label}</span>
      {group.options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          onClick={() => choose(group, o.id)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function DesignPicker() {
  return (
    <div className={styles.picker}>
      {GROUPS.map((group) => (
        <Segment key={group.attr} group={group} />
      ))}
    </div>
  );
}
