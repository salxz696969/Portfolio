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

export const House = set(P.House);
export const User = set(P.User);
export const Stack = set(P.Stack);
export const Code = set(P.Code);
export const Path = set(P.Path);
export const ChatCircle = set(P.ChatCircle);
export const FileText = set(P.FileText);
export const PaperPlaneTilt = set(P.PaperPlaneTilt);
export const EnvelopeSimple = set(P.EnvelopeSimple);
export const Phone = set(P.Phone);
export const Briefcase = set(P.Briefcase);
export const GraduationCap = set(P.GraduationCap);
export const MapPin = set(P.MapPin);
export const Globe = set(P.Globe);
export const ArrowSquareOut = set(P.ArrowSquareOut);
