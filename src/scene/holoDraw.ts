// Canvas drawing shared by the tech-stack hologram panels and drum.
import { CanvasTexture, SRGBColorSpace } from "three";
import { getIcon } from "@/lib/icons";
import { mixHex, rgba } from "./palette";
import { RING_FINISH, rainbowAt } from "./ringFinish";

export interface StackItem {
  name: string;
  icon: string;
}

export interface GridBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

const stackImages = new Map<string, HTMLImageElement>();

/** Load the published artwork before the panels paint their first frame. */
export async function preloadStackLogos(items: readonly StackItem[]) {
  const sources = new Set(items.map((item) => getIcon(item.icon).stackAsset));
  await Promise.all([...sources].map(async (source) => {
    if (!source) return;
    let image = stackImages.get(source);
    if (!image) {
      image = new Image();
      image.src = source;
      stackImages.set(source, image);
    }
    // The vector mark is available if the image cannot load.
    await image.decode().catch(() => stackImages.delete(source));
  }));
}

/** Relative luminance of "#rrggbb", 0 (black) … 1 (white). */
function luminance(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const lin = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
}

/**
 * Stack artwork that is a plain white mark, drawn dark on light glass. The
 * others keep their own colours everywhere: Angular's gradient, and Next.js's
 * black disc, which is the mark nextjs.org itself shows.
 */
const WHITE_ARTWORK = new Set(["codex", "modelcontextprotocol", "github", "express", "opencode"]);

const invertedImages = new Map<HTMLImageElement, HTMLCanvasElement>();

/** A white mark made for dark backgrounds, turned dark for light glass (alpha kept). */
function invertedImage(image: HTMLImageElement) {
  let canvas = invertedImages.get(image);
  if (canvas) return canvas;
  canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const c = canvas.getContext("2d")!;
  c.drawImage(image, 0, 0);
  // Difference with white inverts the colours; drawing the image again with
  // destination-in keeps only its own shape.
  c.globalCompositeOperation = "difference";
  c.fillStyle = "#ffffff";
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.globalCompositeOperation = "destination-in";
  c.drawImage(image, 0, 0);
  invertedImages.set(image, canvas);
  return canvas;
}

/**
 * The colour a logo's vector mark is filled with on this glass: its own,
 * except that on light glass a white mark is drawn dark, and on dark glass a
 * near-black one is lightened, so every logo stands off the glass.
 */
function markColor(color: string, onLight: boolean, ink: string) {
  if (onLight) return luminance(color) > 0.6 ? ink : color;
  return luminance(color) < 0.06 ? mixHex(color, "#ffffff", 0.75) : color;
}

/** Brand icons with their names underneath, in a grid with the last row centred. */
export function drawIconGrid(
  c: CanvasRenderingContext2D,
  items: StackItem[],
  box: GridBox,
  font: string,
  glow: number,
  { maxIcon = 96, labelSize = 27, labelColor = "#d4e4ff", labelShadow = false, onLight = false, ink = "#0b1216" } = {},
) {
  const cols = items.length <= 4 ? items.length : 3;
  const rows = Math.ceil(items.length / cols);
  const cellW = box.width / cols;
  const cellH = box.height / rows;
  const iconSize = Math.min(maxIcon, cellH * 0.46);

  items.forEach((item, i) => {
    const row = Math.floor(i / cols);
    const inRow = Math.min(cols, items.length - row * cols);
    const col = i % cols;
    const cx = box.left + (cols - inRow) * (cellW / 2) + col * cellW + cellW / 2;
    const iconTop = box.top + row * cellH + (cellH - (iconSize + labelSize * 1.7)) / 2;
    const icon = getIcon(item.icon);
    const image = icon.stackAsset ? stackImages.get(icon.stackAsset) : undefined;

    c.save();
    c.shadowColor = icon.color;
    c.shadowBlur = 18 * glow;
    if (image?.naturalWidth) {
      // On light glass a plain white mark is drawn dark.
      const invert = onLight && WHITE_ARTWORK.has(item.icon);
      c.drawImage(invert ? invertedImage(image) : image, cx - iconSize / 2, iconTop, iconSize, iconSize);
    } else {
      c.translate(cx - iconSize / 2, iconTop);
      c.scale(iconSize / 24, iconSize / 24);
      c.fillStyle = markColor(icon.color, onLight, ink);
      c.fill(new Path2D(icon.path), icon.evenOdd ? "evenodd" : "nonzero");
    }
    c.restore();

    c.save();
    c.font = `500 ${labelSize}px ${font}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    if (labelShadow) {
      c.shadowColor = "rgba(0, 6, 20, 0.9)";
      c.shadowBlur = 8;
    }
    c.fillStyle = labelColor;
    c.fillText(item.name, cx, iconTop + iconSize + labelSize * 1.1);
    c.restore();
  });
}

/**
 * Hologram glass in the ring finish's colour over a rectangle: a slightly
 * stronger top, an accent sheen across the top third and faint scanlines.
 */
export function fillHologram(
  c: CanvasRenderingContext2D,
  w: number,
  h: number,
  accent: string,
  surface: string = RING_FINISH.surface,
) {
  // Light glass needs more body to stay readable over the light page.
  const light = surface !== RING_FINISH.surface;
  const body = c.createLinearGradient(0, 0, 0, h);
  body.addColorStop(0, rgba(surface, light ? 0.92 : 0.62));
  body.addColorStop(1, rgba(surface, light ? 0.84 : 0.5));
  c.fillStyle = body;
  c.fillRect(0, 0, w, h);
  const sheen = c.createLinearGradient(0, 0, 0, h * 0.35);
  sheen.addColorStop(0, rgba(accent, 0.16));
  sheen.addColorStop(1, rgba(accent, 0));
  c.fillStyle = sheen;
  c.fillRect(0, 0, w, h * 0.35);
  c.fillStyle = rgba(accent, 0.05);
  for (let y = 8; y < h; y += 6) c.fillRect(0, y, w, 1);
}

/** The rainbow rim's colours left to right across `w`, for outlining a flat screen. */
export function rainbowStroke(c: CanvasRenderingContext2D, w: number) {
  const g = c.createLinearGradient(0, 0, w, 0);
  for (let k = 0; k <= 24; k++) g.addColorStop(k / 24, rainbowAt(k / 24));
  return g;
}

/** A soft disc in the accent colour that fades out at the edge, for pools of light. */
export function softDisc(accent: string) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const c = canvas.getContext("2d")!;
  const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, rgba(accent, 0.6));
  g.addColorStop(0.5, rgba(accent, 0.15));
  g.addColorStop(1, rgba(accent, 0));
  c.fillStyle = g;
  c.fillRect(0, 0, 256, 256);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
