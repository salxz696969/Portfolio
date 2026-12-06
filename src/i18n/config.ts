export const locales = ["en", "km", "ja"] as const;

export type Locale = (typeof locales)[number];

/** The language of the static HTML; the switcher changes it on the client. */
export const defaultLocale: Locale = "en";

/** Language tag for <html lang>. */
export const localeTag: Record<Locale, string> = {
  en: "en",
  km: "km-KH",
  ja: "ja-JP",
};

/** localStorage key that remembers the visitor's choice. */
export const LOCALE_STORAGE_KEY = "locale";

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}

/**
 * The visitor's language: their saved choice, else Khmer or Japanese for a
 * browser in that language, else the default. Browser only. Document.tsx inlines the same rule in its
 * boot script so the page can be hidden before paint.
 */
export function preferredLocale(): Locale {
  try {
    const saved = localStorage.getItem(LOCALE_STORAGE_KEY);
    if (isLocale(saved)) return saved;
  } catch {
    // Storage blocked: fall through to the browser language.
  }
  const browser = navigator.language || "";
  return /^km\b/i.test(browser) ? "km" : /^ja\b/i.test(browser) ? "ja" : defaultLocale;
}
