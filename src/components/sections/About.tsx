import type { ReactNode } from "react";
import type { AboutTile, Dictionary } from "@/i18n";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { Briefcase, Globe, GraduationCap, MapPin } from "lucide-react";
import styles from "./About.module.css";

/** A tile's small label with its icon. */
function Label({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <h3 className={styles.label}>
      {icon}
      {children}
    </h3>
  );
}

function Tile({ tile, icon, className }: { tile: AboutTile; icon: ReactNode; className?: string }) {
  return (
    <div className={`${styles.tile} ${className}`}>
      <Label icon={icon}>{tile.label}</Label>
      <p className={styles.value}>{tile.value}</p>
      <p className={styles.detail}>{tile.detail}</p>
    </div>
  );
}

/** A bento: the intro in a wide tile, then now, education, location and languages. */
export function About({ dict }: { dict: Dictionary }) {
  const { about } = dict;
  return (
    <section id="about" className={styles.about} aria-labelledby="about-title">
      <div className={`container ${styles.grid}`}>
        <div className={styles.anchor} data-tour-anchor="about" />
        <div className={styles.body}>
          <SectionTitle number={1} id="about-title">
            {about.title}
          </SectionTitle>
          <div className={styles.bento}>
            <p className={`${styles.tile} ${styles.intro}`}>{about.intro}</p>
            <Tile tile={about.now} icon={<Briefcase className="btn-glyph" />} className={styles.now} />
            <Tile tile={about.education} icon={<GraduationCap className="btn-glyph" />} className={styles.education} />
            <Tile tile={about.location} icon={<MapPin className="btn-glyph" />} className={styles.location} />
            <div className={`${styles.tile} ${styles.languages}`}>
              <Label icon={<Globe className="btn-glyph" />}>{about.languages.label}</Label>
              <ul className={styles.meters}>
                {about.languages.items.map((item) => (
                  <li key={item.name}>
                    <span className={styles.language}>{item.name}</span>
                    <span className={styles.meter} data-bars={item.bars} aria-hidden="true">
                      <i />
                      <i />
                      <i />
                    </span>
                    <span className="sr-only">{item.level}</span>
                  </li>
                ))}
              </ul>
              <p className={styles.detail} aria-hidden="true">
                {about.languages.note}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
