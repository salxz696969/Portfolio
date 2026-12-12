// Writes an 800px-wide copy of every project screenshot, for phones and
// narrow screens (the galleries' srcset in ProjectGallery.tsx).
//
//   node scripts/make-thumbs.mjs
//
// public/projects/<id>.webp -> <id>-800w.webp, <id>/<n>.webp -> <id>/<n>-800w.webp.
// Run it again after adding or changing a screenshot.
import sharp from "sharp";
import { readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const projects = path.join(root, "public", "projects");
const WIDTH = 800;
const SMALL = /-800w\.webp$/;

const files = (await readdir(projects, { recursive: true }))
  .filter((file) => file.endsWith(".webp") && !SMALL.test(file))
  .map((file) => path.join(projects, file));

for (const file of files) {
  const out = file.replace(/\.webp$/, "-800w.webp");
  await sharp(file).resize({ width: WIDTH, kernel: "lanczos3" }).webp({ quality: 82 }).toFile(out);
  console.log(`Wrote ${path.relative(root, out)}`);
}
