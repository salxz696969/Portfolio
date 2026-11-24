import { profile, siteUrl } from "@/content/profile";
import type { Dictionary } from "@/i18n";

/** schema.org Person data for search engines. */
export function PersonJsonLd({ dict }: { dict: Dictionary }) {
  const data = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: "Sao Visal",
    alternateName: "សៅ វិសាល",
    url: siteUrl,
    image: `${siteUrl}${profile.facePath}`,
    jobTitle: dict.person.role,
    email: `mailto:${profile.email}`,
    address: { "@type": "PostalAddress", addressLocality: "Phnom Penh", addressCountry: "KH" },
    alumniOf: { "@type": "CollegeOrUniversity", name: "Cambodia Academy of Digital Technology" },
    sameAs: [profile.github, profile.linkedin],
  };
  return (
    <script
      type="application/ld+json"
      // JSON.stringify output is safe here: the data is static and contains no "</script>".
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
