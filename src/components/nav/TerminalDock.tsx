"use client";

import X from "lucide-react/icons/x";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { profile } from "@/content/profile";
import type { Dictionary } from "@/i18n";

const SMALL_SCREEN = "(max-width: 760px)";
const DEFAULT_SIZE = 50;
const MIN_SIZE = 28;
const MAX_SIZE = 80;

function subscribeToScreenSize(listener: () => void) {
  const query = window.matchMedia(SMALL_SCREEN);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}

export function TerminalDock({ id, dict, onClose }: { id: string; dict: Dictionary; onClose: () => void }) {
  const small = useSyncExternalStore(subscribeToScreenSize, () => window.matchMedia(SMALL_SCREEN).matches, () => false);
  const [width, setWidth] = useState(DEFAULT_SIZE);
  const [height, setHeight] = useState(DEFAULT_SIZE);
  const [resizing, setResizing] = useState(false);
  const drag = useRef<{ coordinate: number; size: number }>(null);
  const close = useRef<HTMLButtonElement>(null);
  const size = small ? height : width;

  useEffect(() => close.current?.focus(), []);

  function resize(value: number) {
    const next = Math.max(MIN_SIZE, Math.min(MAX_SIZE, Math.round(value)));
    if (small) setHeight(next);
    else setWidth(next);
  }

  return (
    <aside
      id={id}
      className="group fixed inset-[var(--nav-h)_0_0_auto] z-[calc(var(--z-robot)_+_1)] grid grid-cols-[16px_minmax(0,1fr)] grid-rows-[minmax(0,1fr)] bg-fill text-fg shadow-(--shadow-panel) data-small:inset-[auto_0_0] data-small:grid-cols-[minmax(0,1fr)] data-small:grid-rows-[20px_minmax(0,1fr)] data-small:pb-[env(safe-area-inset-bottom)]"
      aria-label={dict.nav.tui}
      data-small={small ? "" : undefined}
      data-resizing={resizing ? "" : undefined}
      style={small ? { height: `${height}dvh` } : { width: `${width}%` }}
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
      }}
    >
      <div
        className="grid cursor-ew-resize touch-none place-items-center before:h-8 before:w-[3px] before:rounded-[99px] before:bg-muted-2 hover:bg-fill-hover focus-visible:bg-fill-hover focus-visible:-outline-offset-2 group-data-small:cursor-ns-resize group-data-small:before:h-[3px] group-data-small:before:w-8"
        role="separator"
        tabIndex={0}
        aria-label={dict.nav.tuiResize}
        data-tooltip=""
        data-tooltip-side="left"
        aria-orientation={small ? "horizontal" : "vertical"}
        aria-valuemin={MIN_SIZE}
        aria-valuemax={MAX_SIZE}
        aria-valuenow={size}
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          drag.current = { coordinate: small ? event.clientY : event.clientX, size };
          setResizing(true);
        }}
        onPointerMove={(event) => {
          if (!drag.current || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
          const coordinate = small ? event.clientY : event.clientX;
          const viewport = small ? window.innerHeight : document.documentElement.clientWidth;
          resize(drag.current.size + ((drag.current.coordinate - coordinate) / viewport) * 100);
        }}
        onLostPointerCapture={() => {
          drag.current = null;
          setResizing(false);
        }}
        onKeyDown={(event) => {
          const bigger = small ? "ArrowUp" : "ArrowLeft";
          const smaller = small ? "ArrowDown" : "ArrowRight";
          const sizes: Record<string, number> = { [bigger]: size + 4, [smaller]: size - 4, Home: MIN_SIZE, End: MAX_SIZE };
          const next = sizes[event.key];
          if (next === undefined) return;
          event.preventDefault();
          resize(next);
        }}
      />
      <div className="grid grid-rows-[auto_minmax(0,1fr)]">
        <div className="flex items-center justify-between py-1.5 pr-2.5 pl-1 text-[13px]">
          <strong>{dict.nav.tui}</strong>
          <button
            ref={close}
            type="button"
            className="btn btn-small btn-ghost w-8 p-0 [--btn-fill:var(--fill-hover)]"
            aria-label={dict.overlay.close}
            data-tooltip=""
            data-tooltip-side="below"
            onClick={onClose}
          >
            <X className="btn-glyph" aria-hidden="true" />
          </button>
        </div>
        {/* While the grip is dragged, the page keeps the pointer, not the frame. */}
        <iframe className="block size-full border-0 bg-(--bg-dark) group-data-resizing:pointer-events-none" src={profile.tuiUrl} title={dict.nav.tui} />
      </div>
    </aside>
  );
}
