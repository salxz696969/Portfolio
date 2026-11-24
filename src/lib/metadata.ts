import type { Metadata, Viewport } from "next";
import { siteUrl } from "@/content/profile";
import { getDictionary, localePath, localeTag, locales, type Locale } from "@/i18n";

export const viewport: Viewport = {
  themeColor: "#000a1f",
  colorScheme: "dark",
};

export function buildMetadata(locale: Locale): Metadata {
  const dict = getDictionary(locale);
  const languages = Object.fromEntries(locales.map((l) => [localeTag[l], localePath[l]]));
  return {
    metadataBase: new URL(siteUrl),
    title: dict.meta.title,
    description: dict.meta.description,
    authors: [{ name: "Sao Visal", url: siteUrl }],
    alternates: {
      canonical: localePath[locale],
      languages: { ...languages, "x-default": "/" },
    },
    openGraph: {
      type: "website",
      url: localePath[locale],
      title: dict.meta.title,
      description: dict.meta.description,
      locale: localeTag[locale].replace("-", "_"),
      siteName: "Sao Visal",
    },
    twitter: {
      card: "summary",
      title: dict.meta.title,
      description: dict.meta.description,
    },
  };
}
