import type { MetadataRoute } from "next";
import { siteUrl } from "@/content/profile";
import { localePath, localeTag, locales } from "@/i18n";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const languages = Object.fromEntries(
    locales.map((locale) => [localeTag[locale], new URL(localePath[locale], siteUrl).toString()]),
  );
  return locales.map((locale) => ({
    url: new URL(localePath[locale], siteUrl).toString(),
    changeFrequency: "monthly",
    priority: locale === "en" ? 1 : 0.9,
    alternates: { languages },
  }));
}
