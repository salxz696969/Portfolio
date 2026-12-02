"use client";

import { useState } from "react";
import { DECK_DESIGN_LABELS, DECK_DESIGNS, type DeckDesign } from "@/scene/deckLayouts";
import { PALETTES, type PaletteId } from "@/scene/palette";
import styles from "./DesignPicker.module.css";

interface DesignPickerProps {
  deckDesign: DeckDesign;
  onDeckDesign(design: DeckDesign): void;
  palette: PaletteId;
  onPalette(id: PaletteId): void;
}

/**
 * Development-only panel for trying the tech-stack sliding designs and the
 * colour palettes on the running site. Not rendered in production builds.
 */
export function DesignPicker({ deckDesign, onDeckDesign, palette, onPalette }: DesignPickerProps) {
  const [open, setOpen] = useState(() => !window.matchMedia("(max-width: 900px)").matches);

  return (
    <aside className={styles.picker} data-open={open || undefined} aria-label="Design picker">
      <button type="button" className={styles.toggle} onClick={() => setOpen(!open)}>
        {open ? "Hide picker" : "Design picker"}
      </button>
      {open && (
        <>
          <fieldset className={styles.group}>
            <legend>Tech stack slides</legend>
            {DECK_DESIGNS.map((design) => (
              <button
                key={design}
                type="button"
                aria-pressed={design === deckDesign}
                onClick={() => onDeckDesign(design)}
              >
                {DECK_DESIGN_LABELS[design]}
              </button>
            ))}
            <a className={styles.jump} href="#stack">
              Go to the tech stack ↓
            </a>
          </fieldset>
          <fieldset className={styles.group}>
            <legend>Colours</legend>
            {PALETTES.map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={option.id === palette}
                onClick={() => onPalette(option.id)}
              >
                <span className={styles.swatch} style={{ background: option.bg }}>
                  <span style={{ background: option.accent }} />
                </span>
                {option.label}
              </button>
            ))}
          </fieldset>
        </>
      )}
    </aside>
  );
}
