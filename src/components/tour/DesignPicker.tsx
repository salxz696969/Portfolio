"use client";

import { useState } from "react";
import { PALETTES, type PaletteId } from "@/scene/palette";
import { RING_MOVE_LABELS, RING_MOVES, type RingMove } from "@/scene/ringMoves";
import styles from "./DesignPicker.module.css";

interface DesignPickerProps {
  ringMove: RingMove;
  onRingMove(move: RingMove): void;
  palette: PaletteId;
  onPalette(id: PaletteId): void;
}

/**
 * Development-only panel for trying the robot's tech-stack animations and the
 * colour palettes on the running site. Not rendered in production builds.
 */
export function DesignPicker({ ringMove, onRingMove, palette, onPalette }: DesignPickerProps) {
  const [open, setOpen] = useState(true);

  return (
    <aside className={styles.picker} data-open={open || undefined} aria-label="Design picker">
      <button type="button" className={styles.toggle} onClick={() => setOpen(!open)}>
        {open ? "Hide picker" : "Design picker"}
      </button>
      {open && (
        <>
          <fieldset className={styles.group}>
            <legend>Robot on the tech stack</legend>
            {RING_MOVES.map((move) => (
              <button
                key={move}
                type="button"
                aria-pressed={move === ringMove}
                onClick={() => onRingMove(move)}
              >
                {RING_MOVE_LABELS[move]}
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
