// Small line icons for the pop-up panels (stroked, unlike the filled brand icons in lib/icons.ts).
import type { Ink } from "@/lib/icons";

interface GlyphProps {
  size?: number;
  /** Beside a button's label: cropped to `ink` and sized to the capitals (ignores size). */
  inline?: boolean;
}

/** The svg's box: the whole 24×24 grid, or just the ink beside a label. */
function frame(size: number, inline: boolean | undefined, ink: Ink | undefined) {
  return inline && ink
    ? { viewBox: ink.join(" "), className: "btn-glyph" }
    : { viewBox: "0 0 24 24", width: size, height: size };
}

const glyph = (d: string, ink?: Ink) =>
  function Glyph({ size = 16, inline }: GlyphProps) {
    return (
      <svg
        {...frame(size, inline, ink)}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        <path d={d} />
      </svg>
    );
  };

/** Solid icons, for the filled buttons (like iOS's ".fill" symbols). */
const solid = (d: string, ink?: Ink) =>
  function Solid({ size = 16, inline }: GlyphProps) {
    return (
      <svg {...frame(size, inline, ink)} fill="currentColor" aria-hidden="true" focusable="false">
        <path d={d} />
      </svg>
    );
  };

export const FileIcon = glyph("M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h4");
// Ink boxes: the path's getBBox, plus half the 1.8 stroke for a line icon.
export const ExternalIcon = glyph("M14 4h6v6M20 4l-9 9M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4", [
  3.1, 3.1, 17.8, 17.8,
]);

/** A round speech bubble with its tail at the bottom left. */
const BUBBLE =
  "M12 3C6.5 3 2 6.6 2 11c0 2.3 1.2 4.4 3.2 5.8-.2 1.4-.8 2.7-1.8 3.7 2-.1 3.8-.8 5.2-1.9 1.1.3 2.2.4 3.4.4 5.5 0 10-3.6 10-8S17.5 3 12 3z";

/** The bubble, filled: "Contact me" and the message pop-up. */
export const MessageFillIcon = solid(BUBBLE, [2, 3, 20, 17.5]);
/** A page with a folded corner and two lines: "View CV". */
export const DocFillIcon = solid(
  "M6 2h8l6 6v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm7 1.5V9h5.5zM8 13v1.6h8V13zm0 3.5v1.6h8v-1.6z",
  [4, 2, 16, 20],
);
/** A paper plane: the message form's send button. */
export const SendFillIcon = solid(
  "M3.4 20.4l17.4-7.5a1 1 0 0 0 0-1.8L3.4 3.6a1 1 0 0 0-1.4 1.2L4.5 12l-2.5 7.2a1 1 0 0 0 1.4 1.2z",
  [1.952, 3.494, 19.412, 17.012],
);

// Section rail
// A head and shoulders, outline only.
export const UserIcon = glyph("M12 11.5a3.75 3.75 0 1 0 0-7.5 3.75 3.75 0 0 0 0 7.5zM4.75 20.25c.9-3.4 3.7-5.5 7.25-5.5s6.35 2.1 7.25 5.5");
// Drawn 0.75 higher than a plain stack so its ink is centred in the box.
export const LayersIcon = glyph("M12 2.25l9 5-9 5-9-5zM3 12.25l9 5 9-5M3 16.75l9 5 9-5");
// Two stops joined by a winding road.
export const RouteIcon = glyph(
  "M3.5 18a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M15.5 6a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M8.5 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.5",
);
// The same bubble as "Contact me", outline only.
export const ChatIcon = glyph(BUBBLE);
