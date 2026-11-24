import type { CSSProperties } from "react";

/** Props for the staggered CSS entrance animation (see `[data-reveal]` in globals.css). */
export function reveal(index: number) {
  return {
    "data-reveal": "",
    style: { "--reveal-index": index } as CSSProperties,
  };
}
