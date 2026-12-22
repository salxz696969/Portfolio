"use client";

import { useEffect, useRef } from "react";
import Mail from "lucide-react/icons/mail";
import { profile, type SocialId } from "@/content/profile";
import type { Dictionary } from "@/i18n";
import { useOpenOverlay } from "@/components/overlays/Overlays";
import { SocialLinks } from "@/components/social/SocialLinks";
import { LoadingHint, RobotLoader } from "@/components/tour/RobotLoader";
import { reveal } from "@/components/ui/reveal";
import { StableLabel } from "@/components/ui/StableLabel";

/** The first screen keeps to two profiles; the rest are in the contact panel and section. */
const HERO_LINKS: readonly SocialId[] = ["github", "linkedin"];

/**
 * Without the 3D tour, the face stands where the robot would, in a
 * robot-style screen.
 */
const FALLBACK_FACE = [
  "absolute top-1/2 left-1/2 aspect-square h-auto w-[min(80%,340px)] -translate-1/2 tour:hidden",
  "rounded-[32%] border-[10px] border-[#eef4ff] object-cover object-[50%_15%]",
  "bg-[radial-gradient(circle_at_50%_40%,color-mix(in_srgb,var(--accent)_32%,var(--bg)),var(--bg-deep)_70%)]",
  "[box-shadow:0_30px_80px_-30px_rgb(var(--accent-rgb)/calc(0.6*var(--glow)))]",
].join(" ");

export function Hero({ dict }: { dict: Dictionary }) {
  const openOverlay = useOpenOverlay();
  // The scroll hint's wheel rolls only while it is on screen: left running, it
  // kept the whole page producing frames in every other section.
  const wheelRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const wheel = wheelRef.current;
    if (!wheel?.parentElement) return;
    const observer = new IntersectionObserver(([entry]) =>
      wheel.toggleAttribute("data-rolling", Boolean(entry?.isIntersecting)),
    );
    observer.observe(wheel.parentElement);
    return () => observer.disconnect();
  }, []);
  return (
    <section
      id="home"
      className="relative flex min-h-svh items-center pt-[calc(var(--nav-h)_+_40px)] pb-[120px] max-lg:items-start"
      aria-labelledby="hero-title"
    >
      <div className="page-wrap grid grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)] items-center gap-10 max-lg:grid-cols-[1fr] max-lg:gap-2">
        <div className="@container">
          <h1
            id="hero-title"
            className="text-[clamp(2.7rem,6.4vw,5.2rem)] leading-(--leading-tight) font-bold tracking-[calc(var(--tracking-tight)*1.5)] km:text-[clamp(2.2rem,5.2vw,4.2rem)]"
            {...reveal(0)}
          >
            {dict.hero.titleBefore}
            {/* Japanese shrinks the name and its ending to fit one line as the column narrows. */}
            <span className="block whitespace-nowrap ja:text-[min(1em,9.4cqi)]">
              <span className="text-accent">{dict.person.name}</span>
              {dict.hero.titleAfter}
              <span className="text-accent">{dict.hero.titleStop}</span>
            </span>
            <span className="mt-[0.22em] block text-[0.52em] font-light tracking-(--tracking-tight) text-muted">
              {dict.person.role}
            </span>
          </h1>
          <div className="mt-10 flex flex-wrap items-center gap-3" {...reveal(1)}>
            <button
              type="button"
              className="btn btn-primary"
              aria-haspopup="dialog"
              onClick={() => openOverlay("contact")}
            >
              <Mail className="btn-glyph solid-mail" aria-hidden="true" />
              <StableLabel dict={dict} pick={(d) => d.hero.contact} />
            </button>
            <SocialLinks dict={dict} variant="buttons" only={HERO_LINKS} />
          </div>
        </div>

        {/* The robot lands here. Without WebGL, the face photo stands in for it. */}
        <div className="relative h-[min(62vh,560px)] max-lg:-order-1 max-lg:h-[30vh]" data-tour-anchor="hero">
          {/* eslint-disable-next-line @next/next/no-img-element -- static export, no image optimisation */}
          <img
            className={FALLBACK_FACE}
            src={profile.facePath}
            alt=""
            width={995}
            height={1280}
            loading="lazy"
          />
          <RobotLoader dict={dict} />
        </div>
      </div>

      <LoadingHint dict={dict} />

      {/* While the robot loads, the loading hint stands here instead. */}
      <a
        className="absolute bottom-[30px] left-1/2 flex -translate-x-1/2 items-center gap-3 font-code text-[0.8rem] whitespace-nowrap text-muted-2 transition-colors duration-200 hover:text-accent tour-loading:invisible max-phone:hidden"
        href="#about"
      >
        <span
          className="flex h-[31px] w-5 justify-center rounded-[11px] border-[1.5px] border-current pt-1.5"
          aria-hidden="true"
        >
          <span ref={wheelRef} className="h-1.5 w-[3px] rounded-[2px] bg-accent data-rolling:animate-wheel" />
        </span>
        {dict.hero.scroll}
      </a>
    </section>
  );
}
