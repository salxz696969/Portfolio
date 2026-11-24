export const locales = ["en", "km"] as const;

export type Locale = (typeof locales)[number];

/** The language of the static HTML; the switcher changes it on the client. */
export const defaultLocale: Locale = "en";

/** Language tag for <html lang>. */
export const localeTag: Record<Locale, string> = {
  en: "en",
  km: "km-KH",
};

/** localStorage key that remembers the visitor's choice. */
export const LOCALE_STORAGE_KEY = "locale";

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}

/**
 * The visitor's language: their saved choice, else Khmer for a Khmer browser,
 * else the default. Browser only. Document.tsx inlines the same rule in its
 * boot script so the page can be hidden before paint.
 */
export function preferredLocale(): Locale {
  try {
    const saved = localStorage.getItem(LOCALE_STORAGE_KEY);
    if (isLocale(saved)) return saved;
  } catch {
    // Storage blocked: fall through to the browser language.
  }
  return /^km\b/i.test(navigator.language || "") ? "km" : defaultLocale;
}
