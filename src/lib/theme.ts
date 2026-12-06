/**
 * Appearance: light or dark mode, the light mode's style and the accent colour.
 * They live on <html data-theme data-light data-accent>, which the boot script
 * in site/Document.tsx sets before paint by the same rules as `preferredTheme()`,
 * `savedLightStyle()` and `savedAccent()`; keep them in sync. CSS keys off the
 * attributes (globals.css) and the tour follows `THEME_EVENT`.
 */
export type Theme = "light" | "dark";

/** The light mode's page colours (globals.css, html[data-light]). */
export const LIGHT_STYLES = ["white", "mist", "paper", "gray", "dusk"] as const;
export type LightStyle = (typeof LIGHT_STYLES)[number];

/** Accent colours (globals.css, html[data-accent]). Azure is the default. */
export const ACCENTS = ["azure", "violet", "emerald", "amber", "rose", "teal"] as const;
export type Accent = (typeof ACCENTS)[number];

/** The robot's speech bubble (tour/Tour.module.css, html[data-bubble]). */
export const BUBBLES = ["classic", "comic", "terminal", "pill", "glass"] as const;
export type Bubble = (typeof BUBBLES)[number];

export const DEFAULT_LIGHT_STYLE: LightStyle = "white";
export const DEFAULT_ACCENT: Accent = "azure";
export const DEFAULT_BUBBLE: Bubble = "classic";

/** localStorage keys that remember the visitor's choices. */
export const THEME_STORAGE_KEY = "theme";
export const LIGHT_STYLE_STORAGE_KEY = "light-style";
export const ACCENT_STORAGE_KEY = "accent";
export const BUBBLE_STORAGE_KEY = "bubble";

export const isBubble = (value: unknown): value is Bubble => (BUBBLES as readonly unknown[]).includes(value);

/** The speech bubble style on the page now. */
export function currentBubble(): Bubble {
  if (typeof document === "undefined") return DEFAULT_BUBBLE;
  const bubble = document.documentElement.dataset.bubble;
  return isBubble(bubble) ? bubble : DEFAULT_BUBBLE;
}

/** Picks the speech bubble style and remembers it. */
export function setBubble(bubble: Bubble) {
  try {
    localStorage.setItem(BUBBLE_STORAGE_KEY, bubble);
  } catch {
    // Storage disabled: the choice just won't be remembered.
  }
  document.documentElement.dataset.bubble = bubble;
  window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: currentTheme() }));
}

/** Fired on window whenever the theme, light style or accent changes. */
export const THEME_EVENT = "site:theme";

export const isTheme = (value: unknown): value is Theme => value === "light" || value === "dark";
export const isLightStyle = (value: unknown): value is LightStyle =>
  (LIGHT_STYLES as readonly unknown[]).includes(value);
export const isAccent = (value: unknown): value is Accent => (ACCENTS as readonly unknown[]).includes(value);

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

/** The light style on the page now. */
export function currentLightStyle(): LightStyle {
  if (typeof document === "undefined") return DEFAULT_LIGHT_STYLE;
  const style = document.documentElement.dataset.light;
  return isLightStyle(style) ? style : DEFAULT_LIGHT_STYLE;
}

/** The accent on the page now. */
export function currentAccent(): Accent {
  if (typeof document === "undefined") return DEFAULT_ACCENT;
  const accent = document.documentElement.dataset.accent;
  return isAccent(accent) ? accent : DEFAULT_ACCENT;
}

const announce = () =>
  window.dispatchEvent(new CustomEvent<Theme>(THEME_EVENT, { detail: currentTheme() }));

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

/** Picks the light mode's style, switches to light mode and remembers both. */
export function setLightStyle(style: LightStyle) {
  save(LIGHT_STYLE_STORAGE_KEY, style);
  save(THEME_STORAGE_KEY, "light");
  document.documentElement.dataset.light = style;
  document.documentElement.dataset.theme = "light";
  announce();
}

/** Picks the accent colour and remembers it. */
export function setAccent(accent: Accent) {
  save(ACCENT_STORAGE_KEY, accent);
  document.documentElement.dataset.accent = accent;
  announce();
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
