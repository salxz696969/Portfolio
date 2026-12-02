import type { Metadata, Viewport } from "next";
import { siteUrl } from "@/content/profile";
import { defaultLocale, getDictionary } from "@/i18n";

export const viewport: Viewport = {
  themeColor: "#040e21",
  colorScheme: "dark",
};

/** Page metadata, in the static HTML's language (English). */
export function buildMetadata(): Metadata {
  const dict = getDictionary(defaultLocale);
  return {
    metadataBase: new URL(siteUrl),
    title: dict.meta.title,
    description: dict.meta.description,
    authors: [{ name: "Sao Visal", url: siteUrl }],
    alternates: { canonical: "/" },
    openGraph: {
      type: "website",
      url: "/",
      title: dict.meta.title,
      description: dict.meta.description,
      locale: "en_US",
      alternateLocale: ["km_KH"],
      siteName: "Sao Visal",
    },
    twitter: {
      card: "summary",
      title: dict.meta.title,
      description: dict.meta.description,
    },
  };
}
