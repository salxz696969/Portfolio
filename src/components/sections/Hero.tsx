import { profile } from "@/content/profile";
import { robotFaces, type FaceStyle } from "@/content/robotFace";
import type { Dictionary } from "@/i18n";
import { SocialLinks } from "@/components/social/SocialLinks";
import { reveal } from "@/components/ui/reveal";
import styles from "./Hero.module.css";

export function Hero({
  dict,
  faceStyle,
  onFaceToggle,
}: {
  dict: Dictionary;
  faceStyle: FaceStyle;
  onFaceToggle: () => void;
}) {
  return (
    <section id="home" className={styles.hero} aria-labelledby="hero-title">
      <div className={`container ${styles.grid}`}>
        <div className={styles.copy}>
          <p className={styles.kicker} {...reveal(0)}>
            {"// "}
            {dict.hero.kicker}
          </p>
          <h1 id="hero-title" className={styles.title} {...reveal(1)}>
            {dict.hero.titleBefore} <span className="accent">{dict.person.name}</span>
            {dict.hero.titleAfter}
            <span className={styles.role}>{dict.person.role}</span>
          </h1>
          <p className={styles.lead} {...reveal(2)}>
            {dict.hero.lead}
          </p>
          <div className={styles.cta} {...reveal(3)}>
            <a className="btn btn-primary" href="#contact">
              {dict.hero.contact}
            </a>
            <a className="btn btn-ghost" href={profile.cvPath} download>
              {dict.hero.cv}
            </a>
          </div>
          <div {...reveal(4)}>
            <SocialLinks dict={dict} variant="chips" className={styles.quick} />
          </div>
        </div>

        {/* The robot lands here. Without WebGL, keep the face switch in the static screen. */}
        <div className={styles.anchor} data-tour-anchor="hero">
          <button
            type="button"
            className={styles.fallbackFace}
            aria-label={dict.robot.switchFace}
            aria-pressed={faceStyle === "features"}
            title={dict.robot.switchFace}
            onClick={onFaceToggle}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- static export, no image optimisation */}
            <img src={robotFaces[faceStyle]} alt="" width={512} height={384} loading="lazy" />
            <span aria-hidden="true">⇄</span>
          </button>
        </div>
      </div>

      <a className={styles.scrollHint} href="#about">
        <span className={styles.mouse} aria-hidden="true">
          <span />
        </span>
        {dict.hero.scroll}
      </a>
    </section>
  );
}
