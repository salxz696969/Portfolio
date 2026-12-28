import {
  AppWindow,
  ArrowsLeftRight,
  CursorClick,
  DRAWN,
  EnvelopeSimple,
  MapPin,
  Phone,
  Sparkle,
  TerminalWindow,
  TreeStructure,
} from "@/components/ui/icons";
import { useTourLoading } from "@/components/tour/loading";
import { getIcon } from "@/lib/icons";

/**
 * Keys that are plain symbols, drawn with Phosphor like every other UI icon:
 * the contact symbols, and stand-ins for the project tags that have no
 * published logo.
 */
const SYMBOLS: Partial<Record<string, typeof EnvelopeSimple>> = {
  mail: EnvelopeSimple,
  phone: Phone,
  pin: MapPin,
  llm: Sparkle,
  terminal: TerminalWindow,
  grpc: ArrowsLeftRight,
  xgboost: TreeStructure,
  automation: CursorClick,
  egui: AppWindow,
};

/**
 * A logo's brand colour; undefined for a Phosphor symbol (CSS falls back to
 * the accent). A white mark's is --mark-light, which turns dark in light mode.
 */
export function logoColor(name: string): string | undefined {
  if (Object.hasOwn(SYMBOLS, name)) return undefined;
  const icon = getIcon(name);
  return icon.lightMark ? "var(--mark-light)" : icon.color;
}

/**
 * A logo's published artwork, asked for once the robot is in: all of them are
 * below the first screen, and two dozen requests at once slowed the robot down.
 */
function Artwork({ href }: { href: string }) {
  const { settled } = useTourLoading();
  return <image href={settled ? href : undefined} width="24" height="24" />;
}

interface IconProps {
  /** A Phosphor symbol from SYMBOLS, or a logo key from `lib/icons.ts`. */
  name: string;
  size?: number;
  /** Use the brand color instead of the current text color. */
  brand?: boolean;
  /** Beside a button's label: sized to match the label, as on the project tags (ignores size). */
  inline?: boolean;
  className?: string;
}

export function Icon({ name, size = 20, brand = false, inline = false, className }: IconProps) {
  const Glyph = Object.hasOwn(SYMBOLS, name) ? SYMBOLS[name] : undefined;
  if (Glyph) {
    return (
      <Glyph
        size={size}
        className={[inline && "btn-glyph", className].filter(Boolean).join(" ") || undefined}
      />
    );
  }

  const icon = getIcon(name);
  // A white mark in its brand colour: light mode inverts it (globals.css).
  const lightMark = brand && icon.lightMark ? "" : undefined;
  if (brand && icon.stackAsset) {
    return (
      <svg
        viewBox="0 0 24 24"
        width={size}
        height={size}
        className={className}
        aria-hidden="true"
        focusable="false"
        data-light-mark={icon.stackLightMark ? "" : undefined}
      >
        <Artwork href={icon.stackAsset} />
      </svg>
    );
  }

  const linkedInBlue = brand && name === "linkedin";
  // A logo shown among Phosphor icons (it has an ink box) is cut to its own
  // drawing: beside a label at cap height (CSS), elsewhere as tall as a
  // Phosphor drawing at this size. Among other brand logos (the tech stack,
  // `brand`) it keeps the full box like they do.
  const ink = !brand || linkedInBlue ? icon.ink : undefined;
  const tall = size * DRAWN;
  return (
    <svg
      viewBox={ink ? ink.join(" ") : "0 0 24 24"}
      width={ink ? (inline ? undefined : (tall * ink[2]) / ink[3]) : size}
      height={ink ? (inline ? undefined : tall) : size}
      aria-hidden="true"
      focusable="false"
      className={[ink && inline && "btn-logo", className].filter(Boolean).join(" ") || undefined}
      data-light-mark={lightMark}
    >
      {linkedInBlue && <rect x="2" y="2" width="20" height="20" fill="#ffffff" />}
      <path
        fill={brand ? icon.color : "currentColor"}
        fillRule={icon.evenOdd ? "evenodd" : undefined}
        d={icon.path}
      />
    </svg>
  );
}
