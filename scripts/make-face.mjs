// Crops the face out of the profile photo and removes its white background,
// producing public/face.webp for the robot's screen.
//
//   node scripts/make-face.mjs <path-to-photo>
//
// The background is removed with a flood fill that starts at the image edges
// and only spreads through near-white pixels, so light skin highlights inside
// the face are kept.
import sharp from "sharp";
import { fileURLToPath } from "node:url";
import path from "node:path";

const src = process.argv[2];
if (!src) {
  console.error("Usage: node scripts/make-face.mjs <path-to-photo>");
  process.exit(2);
}

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const out = path.join(root, "public", "face.webp");
const SIZE = 512;

// Square around the head of the 995x1280 profile photo (hair to chin).
const crop = { left: 97, top: 0, width: 800, height: 800 };

const { data, info } = await sharp(src)
  .extract(crop)
  .resize(SIZE, SIZE)
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });

const { width: w, height: h } = info;
const px = (x, y) => (y * w + x) * 4;
const isBackground = (i) => {
  const r = data[i],
    g = data[i + 1],
    b = data[i + 2];
  const min = Math.min(r, g, b),
    max = Math.max(r, g, b);
  return min > 222 && max - min < 28;
};

// Flood fill from every border pixel.
const bg = new Uint8Array(w * h);
const stack = [];
for (let x = 0; x < w; x++) stack.push([x, 0], [x, h - 1]);
for (let y = 0; y < h; y++) stack.push([0, y], [w - 1, y]);
while (stack.length) {
  const [x, y] = stack.pop();
  if (x < 0 || y < 0 || x >= w || y >= h) continue;
  const k = y * w + x;
  if (bg[k] || !isBackground(px(x, y))) continue;
  bg[k] = 1;
  stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
}

// Distance (in px, up to 3) from the background, for a soft edge.
const near = new Uint8Array(w * h).fill(255);
for (let y = 0; y < h; y++) {
  for (let x = 0; x < w; x++) {
    if (bg[y * w + x]) {
      near[y * w + x] = 0;
      continue;
    }
    let d = 255;
    for (let dy = -3; dy <= 3 && d > 1; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        const nx = x + dx,
          ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h || !bg[ny * w + nx]) continue;
        d = Math.min(d, Math.max(Math.abs(dx), Math.abs(dy)));
      }
    }
    near[y * w + x] = d;
  }
}

for (let k = 0; k < w * h; k++) {
  const i = k * 4;
  if (bg[k]) {
    data[i + 3] = 0;
    continue;
  }
  if (near[k] <= 3) {
    // Fade light fringe pixels next to the removed background.
    const min = Math.min(data[i], data[i + 1], data[i + 2]);
    const whiteness = Math.max(0, Math.min(1, (min - 170) / 70));
    const edge = near[k] / 4;
    data[i + 3] = Math.round(255 * Math.max(edge, 1 - whiteness));
  }
}

await sharp(data, { raw: { width: w, height: h, channels: 4 } })
  .webp({ quality: 86, alphaQuality: 90 })
  .toFile(out);
console.log(`Wrote ${out}`);
