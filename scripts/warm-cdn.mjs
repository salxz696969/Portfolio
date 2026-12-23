// Fetches every file of the live site once, so Vercel's servers near you have
// them and the next visitor doesn't wait. A deployment empties that cache, and
// the first visit after one took twice as long. It only warms the region this
// runs from.
//
//   pnpm warm            the live site
//   pnpm warm <url>      another address of it
import { readdir } from "node:fs/promises";
import { relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const site = new URL(process.argv[2] ?? "https://saovisal.me");
const publicDir = fileURLToPath(new URL("../public", import.meta.url));

const page = await fetch(site);
if (!page.ok) throw new Error(`${site} answered HTTP ${page.status}.`);
const html = await page.text();

const built = [...html.matchAll(/\/_next\/static\/[^"'\\\s)]+?\.(?:js|css|woff2)/g)].map(([path]) => path);
const own = (await readdir(publicDir, { recursive: true, withFileTypes: true }))
  .filter((entry) => entry.isFile() && !/\.(?:html|md)$/.test(entry.name))
  .map((entry) => "/" + relative(publicDir, `${entry.parentPath}${sep}${entry.name}`).split(sep).join("/"));

const queue = [...new Set([...built, ...own])];
const total = queue.length;
let missing = 0;
let failed = 0;
await Promise.all(
  Array.from({ length: 8 }, async () => {
    for (let path = queue.shift(); path; path = queue.shift()) {
      const response = await fetch(new URL(path, site)).catch(() => null);
      await response?.arrayBuffer().catch(() => undefined);
      if (!response?.ok) failed++;
      else if (response.headers.get("x-vercel-cache") === "MISS") missing++;
    }
  }),
);
console.log(`${total} files checked on ${site.host}: ${missing} were not cached yet${failed ? `, ${failed} failed` : ""}.`);
