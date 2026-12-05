import type { Dictionary } from "@/i18n";
import { SectionTitle } from "@/components/ui/SectionTitle";
import styles from "./About.module.css";

export function About({ dict }: { dict: Dictionary }) {
  const { about } = dict;
  return (
    <section id="about" className={styles.about} aria-labelledby="about-title">
      <div className={`container ${styles.grid}`}>
        <div className={styles.anchor} data-tour-anchor="about" />
        <div>
          <SectionTitle number={1} id="about-title">
            {about.title}
          </SectionTitle>
          <p className={styles.intro}>{about.intro}</p>
          <dl className={styles.list}>
            {about.facts.map((fact) => (
              <div key={fact.label} className={styles.row}>
                <dt>{fact.label}</dt>
                <dd>
                  <span className={styles.value}>{fact.value}</span>
                  {fact.detail && <span className={styles.detail}>{fact.detail}</span>}
                </dd>
              </div>
            ))}
            <div className={styles.row}>
              <dt>{about.languagesLabel}</dt>
              <dd>
                <ul className={styles.languages}>
                  {about.languages.map((language) => (
                    <li key={language.name}>
                      <span className={styles.value}>{language.name}</span>
                      <span className={styles.level}>{language.level}</span>
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
