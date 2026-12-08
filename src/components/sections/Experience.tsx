import { experience } from "@/content/experience";
import type { Dictionary } from "@/i18n";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { ExperiencePhotos } from "./ExperiencePhotos";
import styles from "./Experience.module.css";

/**
 * Experience. With the 3D tour on, the section is pinned, the robot drives
 * down a road and each card pops up as a sat-nav arrival banner at the bottom
 * of the screen as the car reaches its landmark (the scene shows them), with
 * the stop's place along the route. Without it, the cards are a plain grid.
 * Each card leads with its photos, then the dates, the place, a summary and
 * my roles.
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
          {experience.map((stop, index) => {
            const copy = dict.experience.entries[stop.id];
            const stopOf = dict.experience.stopOf
              .replace("{n}", String(index + 1))
              .replace("{total}", String(experience.length));
            return (
              <li key={stop.id} className={styles.card} data-tour-card>
                <article>
                  <ExperiencePhotos
                    images={stop.images}
                    name={copy.org}
                    photoLabel={dict.experience.photo}
                    badge={stop.current ? dict.experience.current : undefined}
                  />
                  <div className={styles.body}>
                    <p className={styles.arriving}>
                      <span>{dict.experience.arriving}</span>
                      <span>{stopOf}</span>
                    </p>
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
                    <ol className={styles.route} aria-hidden="true">
                      {experience.map((other, i) => (
                        <li key={other.id} data-passed={i <= index || undefined} />
                      ))}
                    </ol>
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
