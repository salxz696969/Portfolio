// How the tech-stack hologram panels are laid out while they slide. Pure maths (no three.js), unit-tested.
import { clamp, smoothstep } from "./math";

/**
 * Drum designs: the groups sit side by side round one turning band (see
 * HoloDrum.ts) instead of on separate panels.
 */
export const DRUM_DESIGNS = ["drum", "prism", "halo", "arc"] as const;
export type DrumDesign = (typeof DRUM_DESIGNS)[number];
/** Panel designs: one flat panel per group, placed by `placePanel`. */
export const PANEL_DESIGNS = ["circle", "carousel", "slides", "cards", "strip", "wheel"] as const;
export type PanelDesign = (typeof PANEL_DESIGNS)[number];

/** The designs to choose from. Every one moves the groups right to left. */
export const DECK_DESIGNS = [...DRUM_DESIGNS, ...PANEL_DESIGNS] as const;
export type DeckDesign = DrumDesign | PanelDesign;

export const isDrumDesign = (design: DeckDesign): design is DrumDesign =>
  (DRUM_DESIGNS as readonly string[]).includes(design);

export const DECK_DESIGN_LABELS: Record<DeckDesign, string> = {
  drum: "Glass drum",
  prism: "Faceted drum",
  halo: "Floating icon ring",
  arc: "Curved wall around the robot",
  circle: "Circle around the robot",
  carousel: "Hologram carousel",
  slides: "Slideshow",
  cards: "Card stack",
  strip: "Filmstrip",
  wheel: "Wheel (flat panels)",
};

export const isDeckDesign = (value: unknown): value is DeckDesign =>
  typeof value === "string" && (DECK_DESIGNS as readonly string[]).includes(value);

/** Size of one panel, in deck units. */
export const PANEL_W = 3.2;
export const PANEL_H = 1.78;
/** The "circle" design: radius of the ring of screens round the robot, and the angle between screens. */
export const CIRCLE_RADIUS = 3.4;
const CIRCLE_STEP = 0.62;

/** A panel's place relative to the front spot: x right, y up, z towards the viewer. */
export interface Placement {
  x: number;
  y: number;
  z: number;
  /** Turn about the vertical axis; positive faces it to the right. */
  yaw: number;
  scale: number;
  opacity: number;
}

export const newPlacement = (): Placement => ({ x: 0, y: 0, z: 0, yaw: 0, scale: 1, opacity: 1 });

/**
 * Which panel is at the front for a scroll progress of 0..1, as a continuous
 * position (0 … count - 1). It moves at a steady pace with no stops.
 */
export function deckPosition(progress: number, count: number): number {
  return clamp(progress) * Math.max(0, count - 1);
}

/**
 * Places a panel that is `offset` panels from the front (0 = at the front,
 * +1 = the next one, waiting on the right, -1 = the one that just left to the
 * left). Every design is continuous in `offset`, so the panels glide.
 */
export function placePanel(
  design: PanelDesign,
  offset: number,
  count: number,
  out: Placement,
): Placement {
  const d = offset;
  const a = Math.abs(d);
  const s = Math.sign(d);
  const near = Math.min(a, 1);
  const far = Math.max(a - 1, 0);
  Object.assign(out, newPlacement());

  switch (design) {
    // Screens on a ring round the robot, all facing it. The front spot is the
    // back of the ring, behind and above the robot; the next screen waits
    // round the ring to the right and the last one moves off round the left.
    case "circle": {
      const angle = d * CIRCLE_STEP;
      out.x = CIRCLE_RADIUS * Math.sin(angle);
      out.z = CIRCLE_RADIUS * (1 - Math.cos(angle));
      out.yaw = -angle;
      out.scale = 1 - 0.12 * near;
      out.opacity = (1 - (d < 0 ? 0.55 : 0.4) * near) * (1 - smoothstep(1.9, 2.7, a));
      break;
    }

    // The front panel big and flat; its neighbours smaller, set back and
    // turned towards the middle, like a curved holographic display.
    case "carousel": {
      out.x = s * (near * 0.66 + far * 0.3) * PANEL_W;
      out.z = -(near * 0.9 + far * 0.5);
      out.yaw = -s * near * 0.5;
      out.scale = 1 - 0.26 * near - 0.08 * Math.min(far, 1);
      // Panels already seen fade more, so they stay out of the way of the list on the left.
      out.opacity = (1 - (d < 0 ? 0.7 : 0.45) * near) * (1 - smoothstep(1.5, 2.3, a));
      break;
    }

    // One panel at a time: the next slides in from the right as the current
    // one slides out to the left, side by side.
    case "slides": {
      out.x = d * PANEL_W * 1.08;
      out.scale = 1 - 0.08 * near;
      out.opacity = 1 - smoothstep(0.35, 0.95, a);
      break;
    }

    // The next panels wait in a stack behind the front one, up and to the
    // right; the front one is swiped away to the left and the stack moves up.
    case "cards": {
      if (d >= 0) {
        out.x = d * 0.38;
        out.y = d * 0.12;
        out.z = -d * 0.55;
        out.scale = 1 - 0.07 * Math.min(d, 4);
        out.opacity = (1 - 0.55 * near) * (1 - smoothstep(1.6, 2.4, d));
      } else {
        out.x = d * PANEL_W * 1.15;
        out.yaw = d * 0.25;
        out.opacity = 1 - smoothstep(0.2, 0.9, a);
      }
      break;
    }

    // All panels in one flat row; the one at the front is full size and bright.
    case "strip": {
      out.x = s * (near * 0.78 + far * 0.62) * PANEL_W;
      out.scale = 1 - 0.34 * near;
      out.opacity = (1 - (d < 0 ? 0.7 : 0.55) * near) * (1 - smoothstep(1.2, 1.8, a));
      break;
    }

    // The panels round a wheel seen from the front, like the old ring but
    // with flat panels; the ones round the back show faintly through.
    case "wheel": {
      const step = (Math.PI * 2) / Math.max(count, 3);
      const radius = PANEL_W / (2 * Math.tan(step / 2));
      const angle = d * step;
      out.x = radius * Math.sin(angle);
      out.z = radius * (Math.cos(angle) - 1);
      out.yaw = angle;
      out.opacity = 0.18 + 0.82 * Math.max(0, Math.cos(angle)) ** 1.5;
      break;
    }
  }
  return out;
}

/**
 * Drum designs: where group `index` is round the drum when `position` is at
 * the front, as an angle from the spot facing the viewer (positive = round to
 * the viewer's right, so sin(angle) is its sideways place). The drum turns
 * rigidly, so this is linear in `position`: the next group comes round from
 * the right. `inside` is for the arc, seen from inside the drum, where the
 * front spot is the middle of the far wall.
 */
export function drumAngle(index: number, position: number, count: number, inside = false): number {
  const step = (Math.PI * 2) / Math.max(count, 3);
  const angle = (index - position) * step;
  return inside ? Math.PI - angle : angle;
}

/** The angle of one group's share of the drum. */
export const drumStep = (count: number) => (Math.PI * 2) / Math.max(count, 3);
