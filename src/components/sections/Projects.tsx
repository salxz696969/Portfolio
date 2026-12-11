import ArrowUpRight from "lucide-react/icons/arrow-up-right";
import { TAG_ICONS, projects } from "@/content/projects";
import type { Dictionary } from "@/i18n";
import { Icon, logoColor } from "@/components/ui/Icon";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { Globe } from "@/components/ui/icons";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import type { CSSProperties } from "react";
import { ProjectGallery } from "./ProjectGallery";
import styles from "./Projects.module.css";

/**
 * The stack: each tool's logo and name, in a pill tinted with the logo's
 * colour (--tag, set per pill; the accent for a symbol).
 */
const TAG =
  "inline-flex h-8 items-center gap-[7px] rounded-full bg-[color-mix(in_srgb,var(--tag,var(--accent))_16%,var(--bg))] pr-3 pl-[9px] text-[13px] leading-[1] font-medium whitespace-nowrap text-fg shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--tag,var(--accent))_42%,transparent)]";

/** The live and code links: compact buttons. */
const LINK = "h-9 gap-[7px] px-2.5 text-[0.8125rem]";

/** A project's role line, its last part (the company or team after " · ") in the accent. */
function RoleLine({ role }: { role: string }) {
  const cut = role.lastIndexOf(" · ");
  if (cut < 0) return role;
  return (
    <>
      {role.slice(0, cut + 3)}
      <strong className="font-semibold text-accent">{role.slice(cut + 3)}</strong>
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
    <section
      id="projects"
      className={`relative pt-[calc(var(--nav-h)_+_40px)] pb-20 tour:z-(--z-above-stage) ${styles.projects}`}
      aria-labelledby="projects-title"
    >
      <div className="page-wrap">
        <SectionTitle number={3} id="projects-title">
          {copy.title}
        </SectionTitle>
      </div>

      <div className={`page-wrap relative mt-10 ${styles.stage}`}>
        <div className={styles.rail} data-tour-anchor="rail" aria-hidden="true">
          <span className={styles.fill} />
        </div>

        <ol className={`m-0 grid list-none gap-[72px] p-0 ${styles.list}`}>
          {projects.map((project, i) => {
            const entry = copy.entries[project.id];
            const side = i % 2 === 0 ? "left" : "right";
            return (
              <li
                key={project.id}
                className={`grid grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] items-center gap-12 max-md:grid-cols-[minmax(0,1fr)] max-md:gap-5 ${styles.project}`}
                data-tour-project
                data-side={side}
              >
                <figure
                  className={`relative m-0 ${side === "right" ? "order-2 max-md:order-0" : ""} ${styles.shot}`}
                  data-tour-shot
                >
                  <ScrollReveal kind="shot">
                    <ProjectGallery
                      name={entry.name}
                      images={project.images}
                      captions={entry.shots}
                      labels={copy.gallery}
                    />
                  </ScrollReveal>
                  <span
                    className={styles.tick}
                    data-tour-tick
                    data-dir={project.folder}
                    aria-hidden="true"
                  />
                </figure>
                <article className={styles.info} data-tour-text>
                  <ScrollReveal kind="text">
                    {/* A short accent bar over the name. */}
                    <h3 className="text-[clamp(1.8rem,3.2vw,2.8rem)] leading-(--leading-tight) font-bold tracking-[-0.03em] before:mb-3.5 before:block before:h-1 before:w-9 before:bg-accent km:tracking-[0]">
                      {entry.name}
                    </h3>
                    {/* Quiet sans under the name, so the name leads. */}
                    <p className="mt-2 text-[0.85rem] text-muted">
                      <RoleLine role={entry.role} />
                    </p>
                    <p className="mt-3.5 max-w-[440px] text-[0.95rem] text-muted">{entry.summary}</p>
                    <ul className="mt-[18px] flex list-none flex-wrap gap-2 p-0">
                      {project.tags.map((tag) => (
                        <li key={tag} className={TAG} style={{ "--tag": logoColor(TAG_ICONS[tag]) } as CSSProperties}>
                          <span className="inline-grid flex-none place-items-center text-accent [&_svg]:block [&_svg]:size-(--ico)">
                            <Icon name={TAG_ICONS[tag]} size={18} brand />
                          </span>
                          <span>{tag}</span>
                        </li>
                      ))}
                    </ul>
                    {(project.live || project.code) && (
                      <div className="mt-5 flex flex-wrap gap-2.5">
                        {project.live && (
                          <a
                            className={`btn btn-primary ${LINK}`}
                            href={project.live}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <Globe weight="regular" className="btn-glyph" />
                            {copy.live}
                            <ArrowUpRight className="size-[1em]" aria-hidden="true" />
                          </a>
                        )}
                        {project.code && (
                          <a
                            className={`btn btn-ghost ${LINK} [--btn-fill:var(--glass-dark-fill)] [--btn-ink:var(--button-ink)] [--btn-shadow:var(--glass-dark-shadow)]`}
                            href={project.code}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <Icon name="github" inline />
                            {copy.code}
                            <ArrowUpRight className="size-[1em]" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    )}
                  </ScrollReveal>
                </article>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
