"use client";

import { experience } from "@/content/experience";
import { profile } from "@/content/profile";
import type { Dictionary } from "@/i18n";
import { Icon } from "@/components/ui/Icon";
import { ExternalIcon, PinIcon } from "./glyphs";
import styles from "./Overlays.module.css";

/** The study entry; every other stop is work. */
const EDUCATION = "cadt";

/**
 * LinkedIn can't be embedded and has no public profile API, so this is a
 * LinkedIn-style summary built from the site's own content, with a link to
 * the real profile.
 */
export function LinkedinPreview({ dict }: { dict: Dictionary }) {
  const t = dict.preview;
  const entries = dict.experience.entries;
  // Newest first, as on LinkedIn.
  const work = experience.filter((stop) => stop.id !== EDUCATION).reverse();
  const study = entries[EDUCATION];

  return (
    <div className={styles.profile}>
      <div className={styles.cover} data-site="linkedin" />
      <div className={styles.identity}>
        {/* eslint-disable-next-line @next/next/no-img-element -- static export, no image optimisation */}
        <img className={`${styles.avatar} ${styles.photo}`} src={profile.facePath} alt="" width={112} height={112} />
        <div className={styles.names}>
          <h2 className={styles.title}>{dict.person.name}</h2>
          <p className={styles.handle}>
            <Icon name="linkedin" size={15} />
            {dict.person.role}
          </p>
        </div>
      </div>

      <div className={styles.body}>
        <ul className={styles.stats}>
          <li>
            <PinIcon size={14} /> {dict.person.location}
          </li>
        </ul>

        <h3 className={styles.sub}>{t.about}</h3>
        <p className={styles.bio}>{dict.about.paragraphs[0]}</p>

        <h3 className={styles.sub}>{t.experience}</h3>
        <ol className={styles.timeline}>
          {work.map((stop) => {
            const entry = entries[stop.id];
            return (
              <li key={stop.id} data-current={stop.current || undefined}>
                <strong>{entry.role}</strong>
                <span>{entry.org}</span>
                <small>{entry.period}</small>
              </li>
            );
          })}
        </ol>

        <h3 className={styles.sub}>{t.education}</h3>
        <ol className={styles.timeline}>
          <li>
            <strong>{study.org}</strong>
            <span>{study.role}</span>
            <small>{study.period}</small>
          </li>
        </ol>
      </div>

      <footer className={styles.foot}>
        <a className="btn btn-primary" href={profile.linkedin} target="_blank" rel="noopener noreferrer">
          {t.open.replace("{site}", dict.social.linkedin)}
          <ExternalIcon />
        </a>
      </footer>
    </div>
  );
}
