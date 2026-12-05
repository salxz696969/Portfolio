// Small line icons for the pop-up panels (stroked, unlike the filled brand icons in lib/icons.ts).

const glyph = (d: string) =>
  function Glyph({ size = 16 }: { size?: number }) {
    return (
      <svg
        viewBox="0 0 24 24"
        width={size}
        height={size}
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

export const FileIcon = glyph("M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h4");
export const DownloadIcon = glyph("M12 4v11M7 10l5 5 5-5M5 20h14");
export const ExternalIcon = glyph("M14 4h6v6M20 4l-9 9M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4");
export const StarIcon = glyph("M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z");
export const PinIcon = glyph("M12 21s-7-7.6-7-12a7 7 0 0 1 14 0c0 4.4-7 12-7 12zM12 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z");
export const CopyIcon = glyph("M9 9h10v10a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2zM5 15H4a1 1 0 0 1-1-1V5a2 2 0 0 1 2-2h9a1 1 0 0 1 1 1v1");
export const CheckIcon = glyph("M5 12.5l4.5 4.5L19 7.5");

// Section rail
// Drawn 0.75 higher than a plain stack so its ink is centred in the box.
export const LayersIcon = glyph("M12 2.25l9 5-9 5-9-5zM3 12.25l9 5 9-5M3 16.75l9 5 9-5");
// Two stops joined by a winding road.
export const RouteIcon = glyph(
  "M3.5 18a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M15.5 6a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M8.5 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.5",
);
// Round message bubble with a curled tail on the right.
export const ChatIcon = glyph(
  "M12 3.5c-5 0-9 3.4-9 7.5s4 7.5 9 7.5c1 0 2-.1 2.9-.4 1.2 1.3 3 2 5.1 1.9-.9-.8-1.5-1.9-1.6-3.2C20.2 15.4 21 13.3 21 11c0-4.1-4-7.5-9-7.5z",
);
