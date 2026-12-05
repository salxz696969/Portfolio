"use client";

import { useEffect, useRef, type ReactNode } from "react";
import styles from "./Overlays.module.css";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  label: string;
  closeLabel: string;
  /** "wide" for the CV, "normal" for the rest. */
  size?: "normal" | "wide";
  children: ReactNode;
}

/**
 * A pop-up panel: a modal <dialog>, so the browser traps focus, closes it on
 * Escape and hands focus back afterwards. A click on the dimmed backdrop also
 * closes it. Its content only mounts while it is open.
 */
export function Modal({ open, onClose, label, closeLabel, size = "normal", children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-label={label}
      data-size={size}
      data-lenis-prevent
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      {open && (
        <div className={styles.panel}>
          <button
            type="button"
            className={styles.close}
            onClick={onClose}
            aria-label={closeLabel}
            data-tooltip=""
            data-tooltip-side="below"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
          <div className={styles.scroll}>{children}</div>
        </div>
      )}
    </dialog>
  );
}
