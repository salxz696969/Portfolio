"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { profile } from "@/content/profile";
import { stack } from "@/content/stack";
import { useLocale } from "@/i18n/LocaleProvider";
import type { TourCopy } from "@/scene";
import { Nav } from "@/components/nav/Nav";
import { About } from "@/components/sections/About";
import { Contact } from "@/components/sections/Contact";
import { Experience } from "@/components/sections/Experience";
import { Footer } from "@/components/sections/Footer";
import { Hero } from "@/components/sections/Hero";
import { OverlayProvider } from "@/components/overlays/Overlays";
import { Projects } from "@/components/sections/Projects";
import { Stack } from "@/components/sections/Stack";
import { SocialDock } from "@/components/social/SocialDock";
import { Tour } from "@/components/tour/Tour";
import type { Palette } from "@/scene/palette";

/** The colour tuning panel, only under `pnpm dev`: production builds leave it out. */
const ColorTuner =
  process.env.NODE_ENV === "development"
    ? dynamic(() => import("@/components/dev/ColorTuner").then((m) => m.ColorTuner), {
        ssr: false,
      })
    : null;

/** The one-page portfolio in the current language. */
export function Portfolio() {
  const { dict } = useLocale();
  // Only the dev colour tuner changes it; undefined means the default palette.
  const [palette, setPalette] = useState<Palette>();
  const tourCopy = useMemo<TourCopy>(
    () => ({
      robot: dict.robot,
      stack: stack.map((group) => ({ title: dict.stack.groups[group.id], items: group.items })),
    }),
    [dict],
  );

  return (
    <OverlayProvider dict={dict}>
      <a className="skip-link" href="#about">
        {dict.nav.skip}
      </a>
      <Tour
        copy={tourCopy}
        faceUrl={profile.facePath}
        modelUrl={profile.robotModelPath}
        carModelUrl={profile.carModelPath}
        faceStyle={profile.robotFace}
        palette={palette}
      />
      {ColorTuner && <ColorTuner onScenePalette={setPalette} />}
      <Nav dict={dict} />
      <SocialDock dict={dict} />
      <main>
        <Hero dict={dict} />
        <About dict={dict} />
        <Stack dict={dict} />
        <Projects dict={dict} />
        <Experience dict={dict} />
        <Contact dict={dict} />
      </main>
      <Footer dict={dict} />
    </OverlayProvider>
  );
}
