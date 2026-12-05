import { Mail, MapPin, Phone, type LucideIcon } from "lucide-react";
import { getIcon } from "@/lib/icons";

/** Keys that are plain symbols, drawn with Lucide like every other UI icon. */
const SYMBOLS: Record<string, LucideIcon> = { mail: Mail, phone: Phone, pin: MapPin };

interface IconProps {
  /** A Lucide symbol from SYMBOLS, or a logo key from `lib/icons.ts`. */
  name: string;
  size?: number;
  /** Use the brand color instead of the current text color. */
  brand?: boolean;
  /** Beside a button's label: sized to the label's capitals (ignores size). */
  inline?: boolean;
  className?: string;
}

export function Icon({ name, size = 20, brand = false, inline = false, className }: IconProps) {
  const Glyph = SYMBOLS[name];
  if (Glyph) {
    return <Glyph size={size} className={[inline && "btn-glyph", className].filter(Boolean).join(" ")} />;
  }

  const icon = getIcon(name);
  // A logo shown among Lucide icons (it has an ink box) is cut to its own
  // drawing: beside a label at cap height (CSS), elsewhere as tall as a Lucide
  // drawing at this size (22 of its 24 units, stroke included). Among other
  // brand logos (the tech stack, `brand`) it keeps the full box like they do.
  const ink = brand ? undefined : icon.ink;
  const tall = (size * 22) / 24;
  return (
    <svg
      viewBox={ink ? ink.join(" ") : "0 0 24 24"}
      width={ink ? (inline ? undefined : (tall * ink[2]) / ink[3]) : size}
      height={ink ? (inline ? undefined : tall) : size}
      aria-hidden="true"
      focusable="false"
      className={[ink && inline && "btn-logo", className].filter(Boolean).join(" ") || undefined}
    >
      <path fill={brand ? icon.color : "currentColor"} fillRule={icon.evenOdd ? "evenodd" : undefined} d={icon.path} />
    </svg>
  );
}
