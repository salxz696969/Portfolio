import { experience } from "@/content/experience";
import type { Dictionary } from "@/i18n";
import { Icon } from "@/components/ui/Icon";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { ExperiencePhotos } from "./ExperiencePhotos";
import styles from "./Experience.module.css";

/**
 * Experience. With the 3D tour on, the section is pinned, the robot drives
 * down a road and each card pops up beside its roadside sign (the scene
 * positions the cards). Without it, the cards are a plain grid. Each card
 * leads with its photos, then the dates, the place, a summary and my roles.
 */
export function Experience({ dict }: { dict: Dictionary }) {
  return (
    <section id="experience" className={styles.experience} aria-labelledby="experience-title">
      <div className={styles.inner}>
        <div className={`container ${styles.head}`}>
          <SectionTitle number={4} id="experience-title">
            {dict.experience.title}
          </SectionTitle>
        </div>

        <ol className={styles.cards}>
          {experience.map((stop) => {
            const copy = dict.experience.entries[stop.id];
            return (
              <li key={stop.id} className={styles.card} data-tour-card>
                <article>
                  <ExperiencePhotos
                    images={stop.images}
                    name={copy.org}
                    badge={stop.current ? dict.experience.current : undefined}
                  />
                  <div className={styles.body}>
                    <p className={styles.label}>
                      <span>{copy.period}</span>
                      <span className={styles.rule} aria-hidden="true" />
                      <span>{copy.kind}</span>
                    </p>
                    <h3 className={styles.org}>{copy.org}</h3>
                    <p className={styles.summary}>{copy.summary}</p>
                    <ul className={styles.roles}>
                      {copy.roles.map((role) => (
                        <li key={role}>{role}</li>
                      ))}
                    </ul>
                    {stop.link && copy.linkLabel && (
                      <a
                        className={`btn btn-small btn-ghost ${styles.link}`}
                        href={stop.link}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Icon name="github" inline />
                        {copy.linkLabel}
                      </a>
                    )}
                  </div>
                </article>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
