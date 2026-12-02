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
 * Asphalt strip with edge lines and a dashed centre line. One tile is 8 world
 * units long. The edges glow in neon palettes and are plain painted lines otherwise.
 */
export function roadTexture(repeat: number) {
  const { accent, bgRaise, glow } = scenePalette();
  const texture = canvasTexture(256, 512, (c) => {
    c.fillStyle = glow > 0.5 ? "#061733" : bgRaise;
    c.fillRect(0, 0, 256, 512);
    c.fillStyle = rgba(accent, 0.45 + 0.45 * glow);
    c.fillRect(10, 0, 4 + 3 * glow, 512);
    c.fillRect(242 - 3 * glow, 0, 4 + 3 * glow, 512);
    c.fillStyle = rgba(accent, 0.18 * glow);
    c.fillRect(24, 0, 2, 512);
    c.fillRect(230, 0, 2, 512);
    c.fillStyle = "rgba(220, 240, 255, 0.6)";
    c.fillRect(124, 40, 8, 210);
  });
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(1, repeat);
  return texture;
}

/** Ground grid: one cell per texture repeat. */
export function gridTexture(repeatX: number, repeatY: number) {
  const { accent, bgDeep, glow } = scenePalette();
  const texture = canvasTexture(128, 128, (c) => {
    c.fillStyle = bgDeep;
    c.fillRect(0, 0, 128, 128);
    c.fillStyle = rgba(accent, 0.06 + 0.14 * glow);
    c.fillRect(0, 0, 128, 2);
    c.fillRect(0, 0, 2, 128);
  });
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  return texture;
}

/** Dark facade with a few lit windows. */
export function windowsTexture() {
  const { tint, accent, bgRaise, glow } = scenePalette();
  return canvasTexture(64, 128, (c) => {
    c.fillStyle = glow > 0.5 ? "#04163a" : bgRaise;
    c.fillRect(0, 0, 64, 128);
    for (let y = 8; y < 124; y += 12) {
      for (let x = 6; x < 60; x += 12) {
        const lit = Math.random();
        c.fillStyle =
          lit > 0.82
            ? rgba(tint, 0.5 + 0.35 * glow)
            : lit > 0.6
              ? rgba(accent, 0.2 + 0.15 * glow)
              : "rgba(0, 30, 70, 0.6)";
        c.fillRect(x, y, 6, 6);
      }
    }
  });
}

/** Number plate for a roadside stop sign. */
export function plateTexture(label: string, monoFont: string) {
  const { accent, bgDeep } = scenePalette();
  return canvasTexture(256, 140, (c) => {
    c.fillStyle = bgDeep;
    c.fillRect(0, 0, 256, 140);
    c.strokeStyle = rgba(accent, 0.9);
    c.lineWidth = 6;
    c.strokeRect(6, 6, 244, 128);
    c.fillStyle = accent;
    c.font = `500 84px ${monoFont}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(label, 128, 76);
  });
}
