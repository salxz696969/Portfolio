// Canvas drawing shared by the tech-stack hologram panels and drum.
import { CanvasTexture, SRGBColorSpace } from "three";
import { getIcon } from "@/lib/icons";
import { rgba } from "./palette";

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

/** Brand icons with their names underneath, in a grid with the last row centred. */
export function drawIconGrid(
  c: CanvasRenderingContext2D,
  items: StackItem[],
  box: GridBox,
  font: string,
  glow: number,
  { maxIcon = 96, labelSize = 27, labelColor = "#d4e4ff", labelShadow = false } = {},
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
      c.drawImage(image, cx - iconSize / 2, iconTop, iconSize, iconSize);
    } else {
      c.translate(cx - iconSize / 2, iconTop);
      c.scale(iconSize / 24, iconSize / 24);
      c.fillStyle = icon.color;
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
