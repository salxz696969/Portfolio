import type { CSSProperties } from "react";
import { projects, type Project } from "@/content/projects";
import type { Dictionary } from "@/i18n";
import { SectionTitle } from "@/components/ui/SectionTitle";
import styles from "./Projects.module.css";

/**
 * Projects. With the 3D tour on, the section is pinned: the robot rides a rail
 * down the middle while the projects slide past one at a time with the scroll,
 * alternating sides (the scene sets each project's offset, `--d`). Without it,
 * the projects are a plain list.
 */
export function Projects({ dict }: { dict: Dictionary }) {
  const last = Math.max(1, projects.length - 1);
  return (
    <section id="projects" className={styles.projects} aria-labelledby="projects-title">
      <div className={styles.inner}>
        <div className={`container ${styles.head}`}>
          <SectionTitle number={3} id="projects-title">
            {dict.projects.title}
          </SectionTitle>
          <p className={styles.hint}>{dict.projects.hint}</p>
        </div>

        <div className={`container ${styles.stage}`}>
          <div className={styles.rail} data-tour-anchor="rail" aria-hidden="true">
            <span className={styles.fill} />
            {projects.map((project, i) => (
              <span
                key={project.id}
                className={styles.tick}
                data-tour-tick
                style={{ "--at": i / last } as CSSProperties}
              />
            ))}
          </div>

          <ol className={styles.list}>
            {projects.map((project, i) => {
              const copy = dict.projects.entries[project.id];
              return (
                <li
                  key={project.id}
                  className={styles.project}
                  data-tour-project
                  data-side={i % 2 === 0 ? "left" : "right"}
                >
                  <figure className={styles.shot}>
                    <Screen project={project} caption={dict.projects.screenshot} />
                  </figure>
                  <article className={styles.info}>
                    <p className={styles.label}>
                      <span>{project.year}</span>
                      <span className={styles.rule} aria-hidden="true" />
                      <span>{copy.kind}</span>
                    </p>
                    <h3 className={styles.name}>{copy.name}</h3>
                    <p className={styles.role}>{copy.role}</p>
                    <p className={styles.summary}>{copy.summary}</p>
                    <ul className={styles.features}>
                      {copy.features.map((feature, k) => (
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
                            {dict.projects.live}
                          </a>
                        )}
                        {project.code && (
                          <a className="btn btn-small btn-ghost" href={project.code} target="_blank" rel="noopener noreferrer">
                            {dict.projects.code}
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
      </div>
    </section>
  );
}

/** The project's screenshot, or a drawn stand-in (a browser window or two phones) until there is one. */
function Screen({ project, caption }: { project: Project; caption: string }) {
  if (project.image) {
    return (
      <div className={styles.frame}>
        {/* eslint-disable-next-line @next/next/no-img-element -- static export, no image optimisation */}
        <img src={project.image} alt="" width={1600} height={1000} loading="lazy" decoding="async" />
      </div>
    );
  }
  return (
    <div className={styles.frame} data-placeholder={project.screen}>
      {project.screen === "web" ? (
        <div className={styles.web} aria-hidden="true">
          <div className={styles.chrome}>
            <i />
            <i />
            <i />
            <b />
          </div>
          <div className={styles.app}>
            <div className={styles.side}>
              <i />
              <i />
              <i />
              <i />
            </div>
            <div className={styles.main}>
              <b />
              <div className={styles.tiles}>
                <i />
                <i />
                <i />
              </div>
              <div className={styles.chart}>
                <i style={{ height: "40%" }} />
                <i style={{ height: "65%" }} />
                <i style={{ height: "50%" }} />
                <i style={{ height: "85%" }} />
                <i style={{ height: "60%" }} />
                <i style={{ height: "72%" }} />
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className={styles.phones} aria-hidden="true">
          <div className={styles.phone}>
            <b />
            <i />
            <i />
            <i className={styles.button} />
          </div>
          <div className={styles.phone}>
            <i />
            <i />
            <i />
            <i />
          </div>
        </div>
      )}
      <span className={styles.caption}>{caption}</span>
    </div>
  );
}
