/**
 * Appearance: light or dark mode and the accent colour, the two choices in
 * the colours pop-up (nav/AppearancePicker.tsx). They live on
 * <html data-theme data-accent>, which the boot script in site/Document.tsx
 * sets before paint by the same rules as `preferredTheme()` and
 * `currentAccent()`; keep them in sync. CSS keys off the attributes
 * (globals.css) and the tour follows `THEME_EVENT`.
 */
import { customAccentVars, isHexColor } from "./accent";

export type Theme = "light" | "dark";

/** Accent colours (globals.css, html[data-accent]), round the colour wheel. Azure, the first, is :root's. */
export const ACCENTS = ["azure", "indigo", "fuchsia", "sakura", "ruby", "tangerine", "gold", "emerald"] as const;
type PresetAccent = (typeof ACCENTS)[number];
export type Accent = PresetAccent | "custom";

export const DEFAULT_ACCENT = "azure" satisfies PresetAccent;

/** localStorage keys that remember the visitor's choices. */
export const THEME_STORAGE_KEY = "theme";
export const ACCENT_STORAGE_KEY = "accent";
export const CUSTOM_ACCENT_STORAGE_KEY = "customAccent";
export const DEV_LIGHT_FILL_STORAGE_KEY = "devLightFill";
export const DEV_LIGHT_FILL_PATTERN = /^#([c-f][0-9a-f])\1\1$/i;

/** Fired on window whenever the theme or accent changes. */
export const THEME_EVENT = "site:theme";

export const isTheme = (value: unknown): value is Theme => value === "light" || value === "dark";
export const isAccent = (value: unknown): value is Accent =>
  value === "custom" || (ACCENTS as readonly unknown[]).includes(value);

/** The accent on the page now. */
export function currentAccent(): Accent {
  if (typeof document === "undefined") return DEFAULT_ACCENT;
  const accent = document.documentElement.dataset.accent;
  return isAccent(accent) ? accent : DEFAULT_ACCENT;
}

function applyAccent(accent: Accent) {
  save(ACCENT_STORAGE_KEY, accent);
  document.documentElement.dataset.accent = accent;
  announce();
}

/** Picks a preset accent and remembers it. */
export function setAccent(accent: PresetAccent) {
  applyAccent(accent);
}

/** The custom colour stays available even while a preset is selected. */
export function currentCustomAccent(): string | undefined {
  if (typeof document === "undefined") return undefined;
  return document.documentElement.dataset.customAccent;
}

function updateCustomAccent(color: string) {
  const root = document.documentElement;
  const vars = customAccentVars(color);
  const entries = Object.entries(vars);
  if (root.dataset.customAccent === color && entries.every(([name, value]) => root.style.getPropertyValue(name) === value)) {
    return false;
  }
  save(CUSTOM_ACCENT_STORAGE_KEY, JSON.stringify({ color, vars }));
  for (const [name, value] of entries) root.style.setProperty(name, value);
  root.dataset.customAccent = color;
  return true;
}

/** Refreshes saved shades after the page colors change. */
export function refreshCustomAccent() {
  const color = currentCustomAccent();
  if (isHexColor(color) && updateCustomAccent(color) && currentAccent() === "custom") announce();
}

export function setCustomAccent(color: string) {
  if (!isHexColor(color)) return;
  const changed = updateCustomAccent(color);
  if (currentAccent() !== "custom") applyAccent("custom");
  else if (changed) announce();
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Private mode or storage disabled: the choice just won't be remembered.
  }
}

/** The saved choice, or null to follow the device. */
function savedTheme(): Theme | null {
  const saved = read(THEME_STORAGE_KEY);
  return isTheme(saved) ? saved : null;
}

const systemQuery = () => window.matchMedia("(prefers-color-scheme: light)");

/** The visitor's saved choice, else the device's setting. Browser only. */
export function preferredTheme(): Theme {
  return savedTheme() ?? (systemQuery().matches ? "light" : "dark");
}

/** The theme on the page now (dark before the boot script runs, and on the server). */
export function currentTheme(): Theme {
  if (typeof document === "undefined") return "dark";
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}


const announce = () =>
  window.dispatchEvent(new CustomEvent<Theme>(THEME_EVENT, { detail: currentTheme() }));

export function currentDevLightFill(): string | undefined {
  if (process.env.NODE_ENV !== "development" || typeof document === "undefined") return;
  return document.documentElement.style.getPropertyValue("--dev-light-fill") || undefined;
}

export function setDevLightFill(gray?: string) {
  if (process.env.NODE_ENV !== "development" || (gray && !DEV_LIGHT_FILL_PATTERN.test(gray))) return;
  const root = document.documentElement;
  root.style.setProperty("--dev-light-fill", gray ?? "");
  root.toggleAttribute("data-dev-light-fill", Boolean(gray));
  save(DEV_LIGHT_FILL_STORAGE_KEY, gray ?? "");
}

function apply(theme: Theme) {
  if (currentTheme() === theme && document.documentElement.dataset.theme) return;
  document.documentElement.dataset.theme = theme;
  announce();
}

/** Switches the theme and remembers it. */
export function setTheme(theme: Theme) {
  save(THEME_STORAGE_KEY, theme);
  apply(theme);
}


/**
 * Calls `listener` on every appearance change, and follows the device's
 * setting while the visitor hasn't picked a theme. Returns the unsubscribe.
 */
export function subscribeTheme(listener: (theme: Theme) => void): () => void {
  const onTheme = (event: Event) => listener((event as CustomEvent<Theme>).detail);
  const query = systemQuery();
  const onSystem = () => {
    if (!savedTheme()) apply(query.matches ? "light" : "dark");
  };
  window.addEventListener(THEME_EVENT, onTheme);
  query.addEventListener("change", onSystem);
  return () => {
    window.removeEventListener(THEME_EVENT, onTheme);
    query.removeEventListener("change", onSystem);
  };
}
