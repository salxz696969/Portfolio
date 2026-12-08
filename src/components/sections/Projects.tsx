import ArrowUpRight from "lucide-react/icons/arrow-up-right";
import { TAG_ICONS, projects } from "@/content/projects";
import type { Dictionary } from "@/i18n";
import { Icon, logoColor } from "@/components/ui/Icon";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { Globe } from "@/components/ui/icons";
import type { CSSProperties } from "react";
import { ProjectGallery } from "./ProjectGallery";
import styles from "./Projects.module.css";

/** A project's role line, its last part (the company or team after " · ") in the accent. */
function RoleLine({ role }: { role: string }) {
  const cut = role.lastIndexOf(" · ");
  if (cut < 0) return role;
  return (
    <>
      {role.slice(0, cut + 3)}
      <strong className={styles.org}>{role.slice(cut + 3)}</strong>
    </>
  );
}

/**
 * Projects: a long line down the middle with the projects on alternate sides,
 * scrolling past like the rest of the page. Each project's gallery holds its
 * station at the same height as the gallery's centre. Its `data-dir` supplies
 * the `cd` prompt beside the station. With the 3D tour on, the
 * robot waits beside the line by the text in front, swiping a tablet as the
 * gallery moves on. Without it, the projects are a plain list.
 */
export function Projects({ dict }: { dict: Dictionary }) {
  const copy = dict.projects;
  return (
    <section id="projects" className={styles.projects} aria-labelledby="projects-title">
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
                  <span
                    className={styles.tick}
                    data-tour-tick
                    data-dir={project.folder}
                    aria-hidden="true"
                  />
                </figure>
                <article className={styles.info} data-tour-text>
                  <h3 className={styles.name}>{entry.name}</h3>
                  <p className={styles.role}>
                    <RoleLine role={entry.role} />
                  </p>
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
                          className="btn btn-primary"
                          href={project.live}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Globe weight="regular" className="btn-glyph" />
                          {copy.live}
                          <ArrowUpRight className={styles.external} aria-hidden="true" />
                        </a>
                      )}
                      {project.code && (
                        <a
                          className={`btn btn-ghost ${styles.codeLink}`}
                          href={project.code}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Icon name="github" inline />
                          {copy.code}
                          <ArrowUpRight className={styles.external} aria-hidden="true" />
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
