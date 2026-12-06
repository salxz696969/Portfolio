/**
 * Light and dark mode. The theme lives on <html data-theme>, which the boot
 * script in site/Document.tsx sets before paint by the same rule as
 * `preferredTheme()`; keep the two in sync. CSS keys off
 * html[data-theme="light"] (globals.css) and the tour follows `THEME_EVENT`.
 */
export type Theme = "light" | "dark";

/** localStorage key that remembers the visitor's choice. */
export const THEME_STORAGE_KEY = "theme";

/** Fired on window whenever the theme changes. */
export const THEME_EVENT = "site:theme";

export const isTheme = (value: unknown): value is Theme => value === "light" || value === "dark";

/** The saved choice, or null to follow the device. */
function savedTheme(): Theme | null {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return isTheme(saved) ? saved : null;
  } catch {
    return null;
  }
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

function apply(theme: Theme) {
  if (currentTheme() === theme && document.documentElement.dataset.theme) return;
  document.documentElement.dataset.theme = theme;
  window.dispatchEvent(new CustomEvent<Theme>(THEME_EVENT, { detail: theme }));
}

/** Switches the theme and remembers it. */
export function setTheme(theme: Theme) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Private mode or storage disabled: the choice just won't be remembered.
  }
  apply(theme);
}

/**
 * Calls `listener` on every theme change, and follows the device's setting
 * while the visitor hasn't picked one. Returns the unsubscribe.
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
