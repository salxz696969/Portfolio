import { profile, siteUrl } from "@/content/profile";
import { defaultLocale, getDictionary } from "@/i18n";

/** schema.org Person data for search engines. */
export function PersonJsonLd() {
  const dict = getDictionary(defaultLocale);
  const data = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: "Sao Visal",
    alternateName: "សៅ វិសាល",
    url: siteUrl,
    image: `${siteUrl}${profile.facePath}`,
    jobTitle: dict.person.role,
    email: `mailto:${profile.email}`,
    knowsLanguage: ["km", "en", "ja"],
    address: { "@type": "PostalAddress", addressLocality: "Phnom Penh", addressCountry: "KH" },
    alumniOf: { "@type": "CollegeOrUniversity", name: "Cambodia Academy of Digital Technology" },
    sameAs: [profile.github, profile.linkedin],
  };
  return (
    <script
      type="application/ld+json"
      // Static data with no "</script>" in it, so plain JSON is safe here.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
