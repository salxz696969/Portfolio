"use client";

import Mail from "lucide-react/icons/mail";
import { profile, type SocialId } from "@/content/profile";
import type { Dictionary } from "@/i18n";
import { useOpenOverlay } from "@/components/overlays/Overlays";
import { SocialLinks } from "@/components/social/SocialLinks";
import { LoadingHint, RobotLoader } from "@/components/tour/RobotLoader";
import { reveal } from "@/components/ui/reveal";
import { StableLabel } from "@/components/ui/StableLabel";
import styles from "./Hero.module.css";

/** The first screen keeps to two profiles; the rest are in the contact panel and section. */
const HERO_LINKS: readonly SocialId[] = ["github", "linkedin"];

export function Hero({ dict }: { dict: Dictionary }) {
  const openOverlay = useOpenOverlay();
  return (
    <section id="home" className={styles.hero} aria-labelledby="hero-title">
      <div className={`container ${styles.grid}`}>
        <div className={styles.copy}>
          <h1 id="hero-title" className={styles.title} {...reveal(0)}>
            {dict.hero.titleBefore}
            <span className={styles.name}>
              <span className="accent">{dict.person.name}</span>
              {dict.hero.titleAfter}
              <span className="accent">{dict.hero.titleStop}</span>
            </span>
            <span className={styles.role}>{dict.person.role}</span>
          </h1>
          <div className={styles.actions} {...reveal(1)}>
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
        <div className={styles.anchor} data-tour-anchor="hero">
          {/* eslint-disable-next-line @next/next/no-img-element -- static export, no image optimisation */}
          <img
            className={styles.fallbackFace}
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

      <a className={styles.scrollHint} href="#about">
        <span className={styles.mouse} aria-hidden="true">
          <span />
        </span>
        {dict.hero.scroll}
      </a>
    </section>
  );
}
