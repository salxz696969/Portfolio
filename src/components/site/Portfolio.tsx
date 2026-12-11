"use client";

import { Suspense, useEffect, useMemo } from "react";
import { profile } from "@/content/profile";
import { stack } from "@/content/stack";
import { useLocale } from "@/i18n/LocaleProvider";
import { refreshCustomAccent } from "@/lib/theme";
import type { TourCopy } from "@/scene";
import { Nav } from "@/components/nav/Nav";
import { About } from "@/components/sections/About";
import { GlassTuner } from "@/components/dev/GlassTuner";
import { PopupAnimPicker } from "@/components/dev/PopupAnimPicker";
import { Contact } from "@/components/sections/Contact";
import { Experience } from "@/components/sections/Experience";
import { Hero } from "@/components/sections/Hero";
import { OverlayProvider } from "@/components/overlays/Overlays";
import { Projects } from "@/components/sections/Projects";
import { Stack } from "@/components/sections/Stack";
import { SocialDock } from "@/components/social/SocialDock";
import { Tour } from "@/components/tour/Tour";
import { Tooltips } from "@/components/ui/Tooltips";

/** The one-page portfolio in the current language. */
export function Portfolio() {
  const { dict } = useLocale();
  useEffect(refreshCustomAccent, []);

  const tourCopy = useMemo<TourCopy>(
    () => ({
      robot: dict.robot,
      stack: stack.map((group) => ({ title: dict.stack.groups[group.id], items: group.items })),
      places: dict.experience.places,
    }),
    [dict],
  );

  return (
    <OverlayProvider dict={dict}>
      <a
        className="fixed -top-20 left-4 z-50 rounded-[10px] bg-accent px-4 py-2.5 font-semibold text-accent-ink focus:top-4"
        href="#about"
      >
        {dict.nav.skip}
      </a>
      <Tour
        copy={tourCopy}
        faceUrl={profile.facePath}
        modelUrl={profile.robotModelPath}
        carModelUrl={profile.carModelPath}
        faceStyle={profile.robotFace}
      />
      <Nav dict={dict} />
      <SocialDock dict={dict} />
      <main>
        <Hero dict={dict} />
        <About dict={dict} />
        <Stack dict={dict} />
        <Projects dict={dict} />
        {/* With the tour on, it reserves the drive's scroll distance before the contact section. */}
        <div className="tour:pb-[var(--drive-scroll,0px)]" data-tour-drive-track>
          <Experience dict={dict} />
        </div>
        <Contact dict={dict} />
      </main>
      <Tooltips />
      {process.env.NODE_ENV === "development" && (
        <Suspense>
          <GlassTuner />
          <PopupAnimPicker />
        </Suspense>
      )}
    </OverlayProvider>
  );
}
