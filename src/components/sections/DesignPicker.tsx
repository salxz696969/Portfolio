"use client";

import { useEffect, useSyncExternalStore } from "react";
import styles from "./DesignPicker.module.css";

/**
 * Development only, until the choice is made: switches candidate
 * arrangements of the projects (data attributes on #projects, styled in
 * Projects.module.css) and remembers them.
 * - layout: how the screenshot and the text line up beside the line.
 */
const GROUPS = [
  {
    attr: "layout",
    label: "Layout",
    options: [
      { id: "centre", label: "Centre" },
      { id: "top", label: "Top" },
      { id: "staggered", label: "Staggered" },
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
    if (!section || section.dataset[group.attr] === value) return;
    section.dataset[group.attr] = value;
    // The projects change height: have the tour measure again.
    window.dispatchEvent(new Event("resize"));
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
