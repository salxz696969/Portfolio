import { projects } from "@/content/projects";
import type { Dictionary } from "@/i18n";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { ProjectGallery } from "./ProjectGallery";
import styles from "./Projects.module.css";

/**
 * Projects: a long line down the middle with the projects on alternate sides,
 * scrolling past like the rest of the page. With the 3D tour on, the robot
 * stays mid-screen beside the line, on the side of the screenshot in front of
 * it, and lights it with a beam from its face screen (the scene places the
 * beam and the light on the screenshot). Without it, the projects are a plain list.
 */
export function Projects({ dict }: { dict: Dictionary }) {
  const copy = dict.projects;
  return (
    <section id="projects" className={styles.projects} aria-labelledby="projects-title">
      <div className={`container ${styles.head}`}>
        <SectionTitle number={3} id="projects-title">
          {copy.title}
        </SectionTitle>
        <p className={styles.hint}>{copy.hint}</p>
      </div>

      <div className={`container ${styles.stage}`}>
        <div className={styles.rail} data-tour-anchor="rail" aria-hidden="true">
          <span className={styles.fill} />
        </div>
        <div className={styles.beam} data-tour-beam aria-hidden="true">
          <span className={styles.cone}>
            <span className={styles.haze} />
            <span className={styles.core} />
          </span>
          <span className={styles.pool} />
          <span className={styles.glare} />
        </div>

        <ol className={styles.list}>
          {projects.map((project, i) => {
            const entry = copy.entries[project.id];
            return (
              <li key={project.id} className={styles.project} data-tour-project data-side={i % 2 === 0 ? "left" : "right"}>
                <span className={styles.tick} data-tour-tick aria-hidden="true" />
                <figure className={styles.shot} data-tour-shot>
                  <ProjectGallery
                    name={entry.name}
                    images={project.images}
                    captions={entry.shots}
                    labels={copy.gallery}
                  />
                </figure>
                <article className={styles.info}>
                  <p className={styles.label}>
                    <span>{project.year}</span>
                    <span className={styles.rule} aria-hidden="true" />
                    <span>{entry.kind}</span>
                  </p>
                  <h3 className={styles.name}>{entry.name}</h3>
                  <p className={styles.role}>{entry.role}</p>
                  <p className={styles.summary}>{entry.summary}</p>
                  <ul className={styles.features}>
                    {entry.features.map((feature, k) => (
                      <li key={k}>{feature}</li>
                    ))}
                  </ul>
                  <ul className={styles.tags}>
                    {project.tags.map((tag) => (
                      <li key={tag}>{tag}</li>
                    ))}
                  </ul>
                  {(project.live || project.code) && (
                    <div className={styles.links}>
                      {project.live && (
                        <a className="btn btn-small btn-primary" href={project.live} target="_blank" rel="noopener noreferrer">
                          {copy.live}
                        </a>
                      )}
                      {project.code && (
                        <a className="btn btn-small btn-ghost" href={project.code} target="_blank" rel="noopener noreferrer">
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
