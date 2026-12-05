import { TAG_ICONS, projects } from "@/content/projects";
import type { Dictionary } from "@/i18n";
import { Icon } from "@/components/ui/Icon";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { Briefcase } from "@/components/ui/icons";
import { DesignPicker } from "./DesignPicker";
import { ProjectGallery } from "./ProjectGallery";
import styles from "./Projects.module.css";

/** The role, split at " · " into what I did and where (or with whom). */
function Role({ role }: { role: string }) {
  const [what, ...where] = role.split(" · ");
  return (
    <p className={styles.role}>
      <Briefcase viewBox="0 24 256 192" className={styles.roleIcon} />
      <span className={styles.roleWhat}>{what}</span>
      {where.length > 0 && <span className={styles.roleWhere}>{where.join(" · ")}</span>}
    </p>
  );
}
/**
 * Projects: a long line down the middle with the projects on alternate sides,
 * scrolling past like the rest of the page. Each project has a large outlined
 * number at its top and a station on the line (its tick carries the folder
 * name for the CSS's `cd` label). With the 3D tour on, the robot
 * stays mid-screen beside the line, on the side of the screenshot in front of
 * it, swiping a tablet as the gallery moves on. Without it, the projects are
 * a plain list.
 */
export function Projects({ dict }: { dict: Dictionary }) {
  const copy = dict.projects;
  return (
    <section
      id="projects"
      className={styles.projects}
      aria-labelledby="projects-title"
      data-design="tiles"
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
                <span
                  className={styles.chapter}
                  data-n={String(i + 1).padStart(2, "0")}
                  aria-hidden="true"
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span
                  className={styles.tick}
                  data-tour-tick
                  data-dir={project.folder}
                  aria-hidden="true"
                />
                <figure className={styles.shot} data-tour-shot>
                  <ProjectGallery
                    name={entry.name}
                    images={project.images}
                    captions={entry.shots}
                    labels={copy.gallery}
                  />
                </figure>
                <article className={styles.info}>
                  <div className={styles.main}>
                    <p className={styles.label}>
                      <span>{project.year}</span>
                      <span className={styles.rule} aria-hidden="true" />
                      <span>{entry.kind}</span>
                    </p>
                    <h3 className={styles.name}>{entry.name}</h3>
                    <p className={styles.summary}>{entry.summary}</p>
                  </div>
                  <Role role={entry.role} />
                  <ul className={styles.tags}>
                    {project.tags.map((tag) => (
                      <li key={tag}>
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
