import { experience } from "@/content/experience";
import type { Dictionary } from "@/i18n";
import { SectionTitle } from "@/components/ui/SectionTitle";
import styles from "./Experience.module.css";

/**
 * Experience. With the 3D tour on, the section is pinned, the robot drives
 * down a road and each card pops up beside its roadside sign (the scene
 * positions the cards). Without it, the cards are a plain grid.
 */
export function Experience({ dict }: { dict: Dictionary }) {
  return (
    <section id="experience" className={styles.experience} aria-labelledby="experience-title">
      <div className={styles.inner}>
        <div className={`container ${styles.head}`}>
          <SectionTitle number={3} id="experience-title">
            {dict.experience.title}
          </SectionTitle>
          <p className={styles.hint}>{dict.experience.hint}</p>
        </div>

        <ol className={styles.cards}>
          {experience.map((stop, i) => {
            const copy = dict.experience.entries[stop.id];
            return (
              <li key={stop.id} className={styles.card} data-tour-card>
                <article>
                  <header className={styles.meta}>
                    <span>
                      {String(i + 1).padStart(2, "0")} · {copy.period}
                    </span>
                    {stop.current && (
                      <span className={styles.badge}>{dict.experience.current}</span>
                    )}
                  </header>
                  <h3>{copy.org}</h3>
                  <p className={styles.role}>{copy.role}</p>
                  <ul className={styles.points}>
                    {copy.points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                  <footer className={styles.foot}>
                    {stop.tags.map((tag) => (
                      <span key={tag} className={styles.tag}>
                        {tag}
                      </span>
                    ))}
                    {stop.link && copy.linkLabel && (
                      <a
                        className={styles.link}
                        href={stop.link}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {copy.linkLabel}
                      </a>
                    )}
                  </footer>
                </article>
              </li>
            );
          })}
        </ol>

        <ol className={styles.progress} aria-hidden="true">
          {experience.map((stop, i) => (
            <li key={stop.id} data-tour-progress-item>
              <span className={styles.bar}>
                <i />
              </span>
              <span>{String(i + 1).padStart(2, "0")}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
