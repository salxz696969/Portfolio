import { TAG_ICONS, projects } from "@/content/projects";
import type { Dictionary } from "@/i18n";
import { Icon, logoColor } from "@/components/ui/Icon";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { Globe } from "@/components/ui/icons";
import type { CSSProperties } from "react";
import { DesignPicker } from "./DesignPicker";
import { ProjectGallery } from "./ProjectGallery";
import styles from "./Projects.module.css";

/**
 * Projects: a long line down the middle with the projects on alternate sides,
 * scrolling past like the rest of the page. Each project's title holds its
 * station on the line (the tick, placed back out on the line; its `data-dir`
 * gives the CSS's `cd` label beside the title). With the 3D tour on, the
 * robot stands below the text in front, by the line, swiping a tablet as the
 * gallery moves on. Without it, the projects are a plain list.
 */
export function Projects({ dict }: { dict: Dictionary }) {
  const copy = dict.projects;
  return (
    <section
      id="projects"
      className={styles.projects}
      aria-labelledby="projects-title"
      data-label="terminal"
    >
      {process.env.NODE_ENV !== "production" && <DesignPicker />}
      <div className={`container ${styles.head}`}>
        <SectionTitle number={3} id="projects-title">
          {copy.title}
        </SectionTitle>
      </div>

      <div className={`container ${styles.stage}`}>
        <div className={styles.rail} data-tour-anchor="rail" aria-hidden="true">
          <span className={styles.fill} />
        </div>

        <ol className={styles.list}>
          {projects.map((project, i) => {
            const entry = copy.entries[project.id];
            return (
              <li
                key={project.id}
                className={styles.project}
                data-tour-project
                data-side={i % 2 === 0 ? "left" : "right"}
              >
                <figure className={styles.shot} data-tour-shot>
                  <ProjectGallery
                    name={entry.name}
                    images={project.images}
                    captions={entry.shots}
                    labels={copy.gallery}
                  />
                </figure>
                <article className={styles.info} data-tour-text>
                  <p className={styles.label}>
                    <span>{project.year}</span>
                    <span className={styles.rule} aria-hidden="true" />
                    <span>{entry.kind}</span>
                  </p>
                  <h3 className={styles.name}>
                    {entry.name}
                    <span
                      className={styles.tick}
                      data-tour-tick
                      data-dir={project.folder}
                      aria-hidden="true"
                    />
                  </h3>
                  <p className={styles.role}>{entry.role}</p>
                  <p className={styles.summary}>{entry.summary}</p>
                  <ul className={styles.tags}>
                    {project.tags.map((tag) => (
                      <li key={tag} style={{ "--tag": logoColor(TAG_ICONS[tag]) } as CSSProperties}>
                        <span className={styles.mark}>
                          <Icon name={TAG_ICONS[tag]} size={18} brand />
                        </span>
                        <span>{tag}</span>
                      </li>
                    ))}
                  </ul>
                  {(project.live || project.code) && (
                    <div className={styles.links}>
                      {project.live && (
                        <a
                          className="btn btn-small btn-primary"
                          href={project.live}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Globe weight="regular" className="btn-glyph" />
                          {copy.live}
                        </a>
                      )}
                      {project.code && (
                        <a
                          className="btn btn-small btn-ghost"
                          href={project.code}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Icon name="github" inline />
                          {copy.code}
                        </a>
                      )}
                    </div>
                  )}
                </article>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
