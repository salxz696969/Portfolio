"use client";

import { useEffect, useRef, type ReactNode } from "react";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  label: string;
  closeLabel: string;
  /**
   * Both are solid panels in the theme's neutral pop-up gray (`popup`).
   * "document" for the CV: wide and tall, the close button top left. "glass"
   * for the rest: narrow, the close button top right.
   */
  look?: "glass" | "document";
  children: ReactNode;
}

const CLOSE =
  "bg-(--popup-inset) text-muted shadow-[inset_0_0_0_1px_var(--line)] hover:bg-(--popup-inset-hover) hover:text-fg";

const LOOK = {
  glass: {
    dialog: "backdrop:bg-(--popup-backdrop)",
    panel: "w-[min(440px,100%)] rounded-[20px] popup",
    close: `top-3.5 right-3.5 ${CLOSE}`,
  },
  document: {
    dialog: "backdrop:bg-(--popup-backdrop)",
    panel: "h-[calc(100dvh_-_32px)] w-[min(900px,100%)] rounded-[14px] popup",
    close: `top-[11px] left-4 ${CLOSE}`,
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
