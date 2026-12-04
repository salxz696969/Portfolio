// Builds the site icons from the profile photo (public/profile.jpg): head and
// shoulders, for the browser tab and for phone home screens.
//
//   node scripts/make-icons.mjs
//
// Writes src/app/icon.png (rounded corners) and src/app/apple-icon.png (square).
import sharp from "sharp";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const photo = path.join(root, "public", "profile.jpg");

// Square from the top of the 995x1280 photo: head, shoulders, suit and tie.
const crop = { left: 0, top: 10, width: 995, height: 995 };

async function icon(size, out, { round }) {
  const head = await sharp(photo).extract(crop).resize(size, size, { kernel: "lanczos3" }).toBuffer();
  // Rounded corners rather than a circle, so the shoulders aren't cut off.
  const radius = round ? size * 0.2 : 0;
  const mask = `<rect width="${size}" height="${size}" rx="${radius}" fill="#fff"/>`;
  await sharp(head)
    .ensureAlpha()
    .composite([{ input: Buffer.from(`<svg width="${size}" height="${size}">${mask}</svg>`), blend: "dest-in" }])
    .png({ compressionLevel: 9 })
    .toFile(out);
  console.log(`Wrote ${out}`);
}

// Browsers scale the tab icon down; iOS rounds the home-screen icon's corners itself.
await icon(192, path.join(root, "src", "app", "icon.png"), { round: true });
await icon(180, path.join(root, "src", "app", "apple-icon.png"), { round: false });
