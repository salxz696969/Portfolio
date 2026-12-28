// Phosphor UI icons default to fill. The section links use the regular outline weight.
// Brand logos are separate (ui/Icon.tsx, lib/icons.ts).
import type { ComponentType } from "react";
import type { IconProps } from "@phosphor-icons/react";
import * as P from "@phosphor-icons/react/ssr";

export const WEIGHT = "fill" as const;

/** How much of its box a Phosphor drawing fills: 208 of 256 units (globals.css `.btn-glyph` uses it too). */
export const DRAWN = 208 / 256;

const set = (Glyph: ComponentType<IconProps>) =>
  function SiteIcon(props: IconProps) {
    return <Glyph weight={WEIGHT} aria-hidden="true" focusable="false" {...props} />;
  };

export const User = set(P.User);
export const House = set(P.House);
export const Stack = set(P.Stack);
export const Code = set(P.Code);
export const Path = set(P.Path);
export const FileText = set(P.FileText);
export const PaperPlaneTilt = set(P.PaperPlaneTilt);
export const EnvelopeSimple = set(P.EnvelopeSimple);
export const Phone = set(P.Phone);
export const Briefcase = set(P.Briefcase);
export const GraduationCap = set(P.GraduationCap);
export const MapPin = set(P.MapPin);
export const Globe = set(P.Globe);
export const ArrowSquareOut = set(P.ArrowSquareOut);// Screenshot gallery controls.
export const CaretLeft = set(P.CaretLeft);
export const CaretRight = set(P.CaretRight);
export const ArrowsOutSimple = set(P.ArrowsOutSimple);
export const X = set(P.X);
export const MagnifyingGlassMinus = set(P.MagnifyingGlassMinus);
export const MagnifyingGlassPlus = set(P.MagnifyingGlassPlus);
// The light/dark button.
export const Sun = set(P.Sun);
export const Moon = set(P.Moon);
// The appearance picker.
export const Palette = set(P.Palette);
export const Check = set(P.Check);
// Stack tags without a published logo.
export const Sparkle = set(P.Sparkle);
export const TerminalWindow = set(P.TerminalWindow);
export const GearSix = set(P.GearSix);
export const ArrowsLeftRight = set(P.ArrowsLeftRight);
export const TreeStructure = set(P.TreeStructure);
export const CursorClick = set(P.CursorClick);
export const AppWindow = set(P.AppWindow);
