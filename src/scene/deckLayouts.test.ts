import { describe, expect, it } from "vitest";
import { deckPosition, drumAngle, newPlacement, PANEL_DESIGNS, placePanel } from "./deckLayouts";

const COUNT = 6;

describe("deckPosition", () => {
  it("runs from the first panel to the last at a steady pace", () => {
    expect(deckPosition(0, COUNT)).toBe(0);
    expect(deckPosition(0.5, COUNT)).toBe(2.5);
    expect(deckPosition(1, COUNT)).toBe(5);
    expect(deckPosition(2, COUNT)).toBe(5);
  });
});

describe.each([false, true])("drumAngle (inside: %s)", (inside) => {
  // Sideways place on screen (the viewer stays in front of the drum either way).
  const side = (index: number, position: number) => Math.sin(drumAngle(index, position, COUNT, inside));
  // Towards the viewer: the front of the drum outside, the far wall inside.
  const facing = (index: number, position: number) => Math.cos(drumAngle(index, position, COUNT, inside)) * (inside ? -1 : 1);

  it("puts the current group square in front of the viewer", () => {
    expect(side(2, 2)).toBeCloseTo(0, 9);
    expect(facing(2, 2)).toBeCloseTo(1, 9);
  });

  it("brings the next group round from the right and sends the last one off to the left", () => {
    expect(side(3, 2.5)).toBeGreaterThan(0);
    expect(side(2, 2.5)).toBeLessThan(0);
  });

  it("turns at a steady rate with the position (rigid, no wobble)", () => {
    const rate = drumAngle(1, 0.01, COUNT, inside) - drumAngle(1, 0, COUNT, inside);
    for (let position = 0; position < 5; position += 0.37) {
      expect(drumAngle(1, position + 0.01, COUNT, inside) - drumAngle(1, position, COUNT, inside)).toBeCloseTo(rate, 9);
    }
  });
});

describe.each(PANEL_DESIGNS)("placePanel: %s", (design) => {
  const at = (offset: number) => placePanel(design, offset, COUNT, newPlacement());

  it("shows the front panel square on, full size and fully visible", () => {
    const front = at(0);
    expect(front.x).toBeCloseTo(0, 9);
    expect(front.y).toBeCloseTo(0, 9);
    expect(front.z).toBeCloseTo(0, 9);
    expect(front.yaw).toBeCloseTo(0, 9);
    expect(front.scale).toBeCloseTo(1, 9);
    expect(front.opacity).toBeCloseTo(1, 9);
  });

  it("brings the next panel in from the right and sends the last one off to the left", () => {
    expect(at(0.5).x).toBeGreaterThan(0);
    expect(at(-0.5).x).toBeLessThan(0);
  });

  it("glides: a small change in position never makes a panel jump", () => {
    let previous = at(-3);
    for (let offset = -3 + 0.01; offset <= 3; offset += 0.01) {
      const next = at(offset);
      expect(Math.hypot(next.x - previous.x, next.y - previous.y, next.z - previous.z)).toBeLessThan(0.12);
      expect(Math.abs(next.yaw - previous.yaw)).toBeLessThan(0.05);
      expect(Math.abs(next.opacity - previous.opacity)).toBeLessThan(0.05);
      previous = next;
    }
  });
});
