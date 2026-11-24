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
          <div className={styles.text}>
            {about.paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
          <dl className={styles.facts}>
            {about.facts.map((fact) => (
              <div key={fact.label} className={styles.fact}>
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>
          <ul className={styles.chips} aria-label={about.softSkillsLabel}>
            {about.softSkills.map((skill) => (
              <li key={skill}>{skill}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
