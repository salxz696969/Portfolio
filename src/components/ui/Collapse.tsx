"use client";

import type { ReactNode } from "react";
import { usePresence } from "./usePresence";

/**
 * Opens its content by growing it from no height (and fading it in), and
 * closes it the same way back before unmounting it, so whatever sits around
 * it (a pop-up's edge) glides instead of jumping. The rows go 0fr ↔ 1fr;
 * @starting-style (`starting:`) gives the first frame.
 */
export function Collapse({ show, children }: { show: boolean; children: ReactNode }) {
  const { mounted, closing, onTransitionEnd } = usePresence(show);
  if (!mounted) return null;
  return (
    <div
      className={`grid transition-[grid-template-rows,opacity] starting:grid-rows-[0fr] starting:opacity-0 ${
        closing
          ? "grid-rows-[0fr] opacity-0 duration-160 ease-[cubic-bezier(0.4,0,1,1)]"
          : "grid-rows-[1fr] opacity-100 duration-220 ease-[cubic-bezier(0.2,0,0,1)]"
      }`}
      inert={closing}
      onTransitionEnd={onTransitionEnd}
    >
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}
