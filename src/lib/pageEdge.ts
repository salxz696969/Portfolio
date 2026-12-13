/**
 * The colour of the page's edges, which Safari tints its top and bottom bars
 * with (and shows past the page when it bounces): the page's own background
 * (`--bg`, which follows the light or dark mode and the accent), blended into
 * the experience map's sky while the map shows. Older Safari reads the
 * `theme-color` meta tag, Safari 26 the page's background colour, so both get
 * it. The boot script in site/Document.tsx sets the first one before paint
 * (`themeColorBoot`); keep its colour parsing in step with `cssColorToHex`.
 */
import { mixHex } from "@/scene/palette";

/** Turns a computed colour ("rgb(9, 10, 11)" or "color(srgb 0.03 0.04 0.05)") into "#rrggbb". */
export function cssColorToHex(color: string): string {
  const scale = color.startsWith("color(") ? 255 : 1;
  const channels = (color.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []).slice(0, 3).map(Number);
  if (channels.length < 3 || channels.some((v) => !Number.isFinite(v))) return "#000000";
  return `#${channels
    .map((v) => Math.round(Math.min(255, Math.max(0, v * scale))).toString(16).padStart(2, "0"))
    .join("")}`;
}

/** Before paint: adds the theme-color tag in the page's background colour (`d` is <html>). */
export const themeColorBoot = `
  try {
    var probe = document.createElement("i");
    probe.hidden = true;
    probe.style.color = "var(--bg)";
    document.body.appendChild(probe);
    var color = getComputedStyle(probe).color;
    probe.remove();
    var scale = /^color\\(/.test(color) ? 255 : 1;
    var meta = document.createElement("meta");
    meta.name = "theme-color";
    meta.content = "#" + color.match(/-?[\\d.]+(?:e-?\\d+)?/g).slice(0, 3).map(function(v) {
      return ("0" + Math.round(Math.min(255, Math.max(0, Number(v) * scale))).toString(16)).slice(-2);
    }).join("");
    document.head.appendChild(meta);
  } catch (e) {}
`;

let page = "";
let sky = "#000000";
let amount = 0;
let shown = "";

/** The page's own background now, "#rrggbb". */
function readPageBackground(): string {
  const probe = document.createElement("i");
  probe.hidden = true;
  probe.style.color = "var(--bg)";
  document.body.appendChild(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return cssColorToHex(color);
}

function show(replace = false) {
  if (!page) page = readPageBackground();
  // Steps of 1/64 are invisible and keep the restyles few while the map fades.
  const k = Math.round(Math.min(1, Math.max(0, amount)) * 64) / 64;
  const edge = k > 0 ? mixHex(page, sky, k) : page;
  if (edge === shown) return;
  shown = edge;
  // The background colour itself, not a custom property: changing one of
  // those on <html> would restyle the whole page on every frame of the drive.
  // Set inline even without the map: iOS Safari may not retint its bars
  // when only a variable behind the stylesheet's colour changes.
  document.documentElement.style.backgroundColor = edge;
  let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  // iOS Safari can miss an edited tag after a theme or accent switch: put in
  // a new one then (not every frame of the drive's fade).
  if (meta && replace) {
    meta.remove();
    meta = null;
  }
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "theme-color";
    document.head.appendChild(meta);
  }
  meta.content = edge;
}

/** Re-reads the page's background, after the light or dark mode or the accent changed. */
export function refreshPageEdge() {
  page = "";
  show(true);
}

/**
 * Blends the edges towards the scene's sky (`color`, "#rrggbb") by `share`,
 * 0 (the page's own background) to 1 (the sky). Cheap to call every frame.
 */
export function setSceneEdge(color: string, share: number) {
  sky = color;
  amount = share;
  show();
}
