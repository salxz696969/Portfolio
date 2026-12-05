"use client";

import { chooseDesign, designOptions, DESIGNS_ENABLED, useDesign, type PopupKind } from "./designs";
import styles from "./PopupDesignPicker.module.css";

/**
 * Development only: a segmented control inside the open pop-up (a modal
 * dialog makes the rest of the page inert) that switches its candidate design.
 */
export function PopupDesignPicker({ kind }: { kind: PopupKind }) {
  const value = useDesign(kind);
  if (!DESIGNS_ENABLED) return null;

  return (
    <div className={styles.picker} role="radiogroup" aria-label={`${kind} pop-up design`}>
      <span>{kind === "cv" ? "CV" : "Message"}</span>
      {designOptions(kind).map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          onClick={() => chooseDesign(kind, o.id)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
