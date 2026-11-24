import { profile } from "@/content/profile";
import { stack } from "@/content/stack";
import { getDictionary, type Locale } from "@/i18n";
import type { TourCopy } from "@/scene";
import { Nav } from "@/components/nav/Nav";
import { About } from "@/components/sections/About";
import { Contact } from "@/components/sections/Contact";
import { Experience } from "@/components/sections/Experience";
import { Footer } from "@/components/sections/Footer";
import { Hero } from "@/components/sections/Hero";
import { Stack } from "@/components/sections/Stack";
import { SocialDock } from "@/components/social/SocialDock";
import { Tour } from "@/components/tour/Tour";
import { PersonJsonLd } from "./PersonJsonLd";

/** The whole one-page portfolio for a locale. */
export function HomePage({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const tourCopy: TourCopy = {
    robot: dict.robot,
    stack: stack.map((group) => ({ title: dict.stack.groups[group.id], items: group.items })),
  };

  return (
    <>
      <a className="skip-link" href="#about">
        {dict.nav.skip}
      </a>
      <Tour copy={tourCopy} faceUrl={profile.facePath} />
      <Nav dict={dict} locale={locale} />
      <SocialDock dict={dict} />
      <main>
        <Hero dict={dict} />
        <About dict={dict} />
        <Stack dict={dict} />
        <Experience dict={dict} />
        <Contact dict={dict} />
      </main>
      <Footer dict={dict} />
      <PersonJsonLd dict={dict} />
    </>
  );
}
