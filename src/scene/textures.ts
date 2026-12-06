import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";
import { rgba, scenePalette } from "./palette";

function canvasTexture(
  width: number,
  height: number,
  paint: (c: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext("2d")!);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Soft round glow, for under-car and headlight light pools. `color` is a "#rrggbb" hex. */
export function radialGlow(color: string, strength = 0.6) {
  return canvasTexture(256, 256, (c) => {
    const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, rgba(color, strength));
    g.addColorStop(0.5, rgba(color, strength * 0.25));
    g.addColorStop(1, rgba(color, 0));
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
  });
}

/**
 * A building's walls: `wall` coloured, with a grid of dark windows, and the
 * matching glow map (white where a window is lit at night, about `lit` of them).
 */
export function facadeTextures(
  wall: string,
  columns: number,
  rows: number,
  random: () => number,
  lit = 0.55,
) {
  const width = 32 * columns;
  const height = 48 * rows;
  const lights: boolean[] = [];
  const cell = (c: CanvasRenderingContext2D, x: number, y: number) =>
    c.fillRect(x * 32 + 7, y * 48 + 10, 18, 26);
  const map = canvasTexture(width, height, (c) => {
    c.fillStyle = wall;
    c.fillRect(0, 0, width, height);
    c.fillStyle = "rgba(0, 0, 0, 0.12)";
    for (let y = 0; y < rows; y++) c.fillRect(0, y * 48 + 44, width, 3);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < columns; x++) {
        lights.push(random() < lit);
        c.fillStyle = "#2f3d52";
        cell(c, x, y);
        c.fillStyle = "rgba(190, 225, 255, 0.35)";
        c.fillRect(x * 32 + 7, y * 48 + 10, 7, 26);
      }
    }
  });
  const glow = canvasTexture(width, height, (c) => {
    c.fillStyle = "#000";
    c.fillRect(0, 0, width, height);
    c.fillStyle = "#fff";
    lights.forEach((on, i) => {
      if (on) cell(c, i % columns, Math.floor(i / columns));
    });
  });
  return { map, glow };
}

/** The road's dashed centre line, white paint: one dash per 4 units of road. */
export function routeTexture() {
  const texture = canvasTexture(16, 64, (c) => {
    c.clearRect(0, 0, 16, 64);
    c.fillStyle = "#ffffff";
    c.fillRect(0, 8, 16, 40);
  });
  texture.wrapT = RepeatWrapping;
  return texture;
}

/** The presentation screen: a title slide with a few bars. */
export function slideTexture(monoFont: string) {
  const { accent, bgDeep } = scenePalette();
  return canvasTexture(320, 180, (c) => {
    c.fillStyle = bgDeep;
    c.fillRect(0, 0, 320, 180);
    c.fillStyle = accent;
    c.font = `600 30px ${monoFont}`;
    c.textBaseline = "top";
    c.fillText("~/talk", 24, 22);
    c.fillStyle = rgba(accent, 0.5);
    [180, 230, 140].forEach((w, i) => c.fillRect(24, 76 + i * 26, w, 12));
    c.fillStyle = rgba(accent, 0.85);
    c.fillRect(250, 80, 46, 70);
  });
}

/** Chalk diagrams visible from above the roofless classroom. */
export function classroomBoardTexture() {
  return canvasTexture(320, 96, (c) => {
    c.fillStyle = "#355955";
    c.fillRect(0, 0, 320, 96);
    c.strokeStyle = "#e2e8d9";
    c.lineWidth = 2.5;
    c.beginPath();
    c.moveTo(32, 74);
    c.lineTo(66, 21);
    c.lineTo(119, 74);
    c.closePath();
    c.moveTo(89, 74);
    c.quadraticCurveTo(89, 58, 108, 62);
    c.moveTo(153, 18);
    c.lineTo(153, 74);
    c.lineTo(296, 74);
    c.moveTo(160, 66);
    c.bezierCurveTo(202, 65, 209, 31, 279, 23);
    c.stroke();
  });
}

/** A blue road sign with a place's name, white on blue like Cambodia's, `width` by 128. */
export function placeSignTexture(name: string, monoFont: string, width = 384) {
  return canvasTexture(width, 128, (c) => {
    c.fillStyle = "#1d5fae";
    c.fillRect(0, 0, width, 128);
    c.strokeStyle = "#ffffff";
    c.lineWidth = 6;
    c.strokeRect(10, 10, width - 20, 108);
    c.fillStyle = "#ffffff";
    c.font = `600 54px ${monoFont}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(name, width / 2, 66, width - 48);
  });
}
