"use client";

import { useSyncExternalStore } from "react";

/**
 * Development only, until the choice is made: candidate designs of the two
 * pop-ups, picked with PopupDesignPicker and remembered in localStorage.
 * Production always shows "current".
 */
export const CV_DESIGNS = [
  { id: "sheet", label: "Sheet" },
  { id: "viewer", label: "Viewer" },
  { id: "side", label: "Side" },
  { id: "current", label: "Current" },
] as const;

export const CONTACT_DESIGNS = [
  { id: "card", label: "Card" },
  { id: "links", label: "Links" },
  { id: "compose", label: "Compose" },
  { id: "current", label: "Current" },
] as const;

export type CvDesign = (typeof CV_DESIGNS)[number]["id"];
export type ContactDesign = (typeof CONTACT_DESIGNS)[number]["id"];

interface Designs {
  cv: CvDesign;
  contact: ContactDesign;
}

export type PopupKind = keyof Designs;

export const DESIGNS_ENABLED = process.env.NODE_ENV !== "production";

const OPTIONS: Record<PopupKind, readonly { id: string; label: string }[]> = {
  cv: CV_DESIGNS,
  contact: CONTACT_DESIGNS,
};

export const designOptions = (kind: PopupKind) => OPTIONS[kind];

const listeners = new Set<() => void>();
const key = (kind: PopupKind) => `popup-design-${kind}`;

function read<K extends PopupKind>(kind: K): Designs[K] {
  if (!DESIGNS_ENABLED) return "current";
  const saved = localStorage.getItem(key(kind));
  const options = OPTIONS[kind];
  return (options.some((o) => o.id === saved) ? saved : options[0]?.id) as Designs[K];
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useDesign<K extends PopupKind>(kind: K): Designs[K] {
  return useSyncExternalStore(
    subscribe,
    () => read(kind),
    () => "current" as Designs[K],
  );
}

export function chooseDesign(kind: PopupKind, id: string) {
  localStorage.setItem(key(kind), id);
  listeners.forEach((listener) => listener());
}
