"use client";

import { useMemo, useState } from "react";
import { profile } from "@/content/profile";
import type { FaceStyle } from "@/content/robotFace";
import { stack } from "@/content/stack";
import { useLocale } from "@/i18n/LocaleProvider";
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

/** The one-page portfolio in the current language. */
export function Portfolio() {
  const { dict } = useLocale();
  const [faceStyle, setFaceStyle] = useState<FaceStyle>("cartoon");
  const tourCopy = useMemo<TourCopy>(
    () => ({
      robot: dict.robot,
      stack: stack.map((group) => ({ title: dict.stack.groups[group.id], items: group.items })),
    }),
    [dict],
  );

  function toggleFace() {
    setFaceStyle((style) => (style === "cartoon" ? "features" : "cartoon"));
  }

  return (
    <>
      <a className="skip-link" href="#about">
        {dict.nav.skip}
      </a>
      <Tour
        copy={tourCopy}
        faceStyle={faceStyle}
        faceToggleLabel={dict.robot.switchFace}
        onFaceToggle={toggleFace}
        modelUrl={profile.robotModelPath}
        carModelUrl={profile.carModelPath}
      />
      <Nav dict={dict} />
      <SocialDock dict={dict} />
      <main>
        <Hero dict={dict} faceStyle={faceStyle} onFaceToggle={toggleFace} />
        <About dict={dict} />
        <Stack dict={dict} />
        <Experience dict={dict} />
        <Contact dict={dict} />
      </main>
      <Footer dict={dict} />
    </>
  );
}
