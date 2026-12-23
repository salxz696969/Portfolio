import type { Metadata, Viewport } from "next";
import { siteUrl } from "@/content/profile";
import { defaultLocale, getDictionary } from "@/i18n";

// No themeColor here: the boot script adds it in the page's own background
// (light or dark mode, any accent) and lib/pageEdge.ts keeps it in step.
export const viewport: Viewport = {
  colorScheme: "dark light",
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
    // The site has its own dark mode: Dark Reader, which would repaint the
    // light one badly, leaves a page with this tag alone.
    other: { "darkreader-lock": "true" },
    ...(process.env.NODE_ENV === "development" && {
      icons: { icon: "/dev-robot-icon.png", apple: "/dev-robot-icon.png" },
    }),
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
