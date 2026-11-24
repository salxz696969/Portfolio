export const locales = ["en", "km"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "en";

/** Public path of each locale's page. English is the site root. */
export const localePath: Record<Locale, string> = {
  en: "/",
  km: "/km",
};

/** Language tag for <html lang> and hreflang. */
export const localeTag: Record<Locale, string> = {
  en: "en",
  km: "km-KH",
};
