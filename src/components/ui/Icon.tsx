import { getIcon } from "@/lib/icons";

interface IconProps {
  name: string;
  size?: number;
  /** Use the brand color instead of the current text color. */
  brand?: boolean;
  /** Beside a button's label: cropped to its ink and sized to the capitals (ignores size). */
  inline?: boolean;
  className?: string;
}

export function Icon({ name, size = 20, brand = false, inline = false, className }: IconProps) {
  const icon = getIcon(name);
  const ink = inline ? icon.ink : undefined;
  return (
    <svg
      viewBox={ink ? ink.join(" ") : "0 0 24 24"}
      width={ink ? undefined : size}
      height={ink ? undefined : size}
      aria-hidden="true"
      focusable="false"
      className={[ink && "btn-glyph", className].filter(Boolean).join(" ") || undefined}
    >
      <path fill={brand ? icon.color : "currentColor"} d={icon.path} />
    </svg>
  );
}
