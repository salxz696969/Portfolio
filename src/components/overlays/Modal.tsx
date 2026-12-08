"use client";

import { useEffect, useRef, type ReactNode } from "react";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  label: string;
  closeLabel: string;
  /**
   * "document" for the CV: wide and tall on the PDF viewer's dark gray, with
   * the close button top left. "glass" for the rest: a narrow frosted panel
   * over a lighter backdrop, the close button top right.
   */
  look?: "glass" | "document";
  children: ReactNode;
}

const LOOK = {
  glass: {
    dialog: "backdrop:bg-[color-mix(in_srgb,var(--backdrop)_65%,transparent)]",
    panel: "w-[min(440px,100%)] rounded-[20px] bg-(--glass-fill) shadow-(--glass-shadow) frost",
    close:
      "top-3.5 right-3.5 bg-(--glass-inset) text-muted shadow-(--glass-inset-shadow) hover:bg-[color-mix(in_srgb,var(--glass-inset),var(--text)_10%)] hover:text-fg",
  },
  document: {
    dialog: "backdrop:bg-(--backdrop)",
    panel:
      "h-[calc(100dvh_-_32px)] w-[min(900px,100%)] rounded-[14px] bg-(--fill-dark) [color-scheme:dark] [--overlay-control-bg:var(--fill-dark-strong)] [--overlay-control-ink:var(--pdf-ink)]",
    close:
      "top-[11px] left-4 bg-(--overlay-control-bg) text-(--overlay-control-ink) hover:bg-[color-mix(in_srgb,var(--overlay-control-bg),var(--overlay-control-ink)_16%)]",
  },
} as const;

/**
 * A pop-up panel: a modal <dialog>, so the browser traps focus, closes it on
 * Escape and hands focus back afterwards. A click on the dimmed backdrop also
 * closes it. Its content only mounts while it is open.
 */
export function Modal({ open, onClose, label, closeLabel, look = "glass", children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const style = LOOK[look];

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={`m-0 h-dvh max-h-none w-screen max-w-none overflow-auto overscroll-contain border-0 bg-transparent p-4 text-fg open:grid open:place-items-center max-sm:p-2 ${style.dialog}`}
      aria-label={label}
      data-lenis-prevent
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      {open && (
        <div
          className={`relative flex max-h-[calc(100dvh_-_32px)] animate-[var(--popup-enter,none)] flex-col overflow-hidden max-sm:max-h-[calc(100dvh_-_16px)] ${style.panel}`}
        >
          {/* A 30px circle with a bigger invisible target round it. */}
          <button
            type="button"
            className={`absolute z-2 grid size-[30px] cursor-pointer place-items-center rounded-full border-0 p-0 transition-colors duration-200 after:absolute after:-inset-[7px] ${style.close}`}
            onClick={onClose}
            aria-label={closeLabel}
            data-tooltip=""
            data-tooltip-side="below"
          >
            <svg
              className="size-3"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={3.2}
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
          {/* Scrolls inside the panel, so the close button stays in its corner. */}
          <div className="flex min-h-0 flex-1 flex-col overflow-auto overscroll-contain">{children}</div>
        </div>
      )}
    </dialog>
  );
}
