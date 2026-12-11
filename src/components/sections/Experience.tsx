import { experience } from "@/content/experience";
import type { Dictionary } from "@/i18n";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { ExperiencePhotos } from "./ExperiencePhotos";
import styles from "./Experience.module.css";

/**
 * Experience. With the 3D tour on, the section is sticky, the robot drives
 * down a road and each card pops up as a sat-nav arrival banner at the bottom
 * of the screen as the car reaches its landmark (the scene shows them), with
 * the stop's place along the route. Without it, the cards are a plain grid.
 * Each card leads with its photos, then the dates, the place, a summary and
 * my roles.
 *
 * On the map a card is the banner, docked at the bottom centre (the scene
 * places it and fades it in): the photo on the left, then "Arriving", the
 * place and its details, and the route. Its section sits above the 3D canvas
 * so the cards stay readable; the background stays clear.
 */
export function Experience({ dict }: { dict: Dictionary }) {
  return (
    <section
      id="experience"
      // Sticky, not pinned by script, so it stays still under a touch scroll;
      // its track in Portfolio.tsx reserves the drive's scroll distance.
      className="relative pt-[calc(var(--nav-h)_+_40px)] pb-20 tour:sticky tour:top-0 tour:z-(--z-above-stage) tour:h-svh tour:p-0"
      aria-labelledby="experience-title"
    >
      <div className="relative tour:h-full tour:overflow-hidden">
        <div className={`page-wrap tour:pt-[calc(var(--nav-h)_+_22px)] ${styles.head}`}>
          <SectionTitle number={4} id="experience-title">
            {dict.experience.title}
          </SectionTitle>
        </div>

        <ol className="page-wrap mt-8 grid list-none grid-cols-[repeat(auto-fill,minmax(min(300px,100%),1fr))] items-start gap-[18px] p-0 tour:pointer-events-none tour:absolute tour:inset-0 tour:m-0 tour:block tour:w-auto">
          {experience.map((stop, index) => {
            const copy = dict.experience.entries[stop.id];
            const stopOf = dict.experience.stopOf
              .replace("{n}", String(index + 1))
              .replace("{total}", String(experience.length));
            return (
              <li
                key={stop.id}
                className="relative rounded-[20px] glass tour:invisible tour:absolute tour:top-0 tour:left-0 tour:w-[min(760px,100vw_-_32px)] tour:origin-bottom tour:rounded-[18px] tour:opacity-0 tour:will-change-[transform,opacity] tour:data-live:pointer-events-auto"
                data-tour-card
              >
                {/* Phones: a 16:9 thumbnail beside the banner's heading and
                    dates, then the place, summary and route across the full
                    width (the text column dissolves into the card's grid). */}
                <article className="tour:grid tour:grid-cols-[200px_minmax(0,1fr)] tour:gap-4 tour:p-3 max-sm:tour:grid-cols-[144px_minmax(0,1fr)] max-sm:tour:gap-x-3 max-sm:tour:gap-y-1 max-sm:tour:p-2.5">
                  <ExperiencePhotos
                    images={stop.images}
                    name={copy.org}
                    photoLabel={dict.experience.photo}
                  />
                  <div className="px-5 pt-4 pb-5 tour:pt-0.5 tour:pr-1 tour:pb-0 tour:pl-0 max-sm:tour:contents">
                    {/* The banner's heading, only on the map. */}
                    <p className="hidden tour:mb-0.5 tour:flex tour:justify-between tour:gap-3 tour:text-[13px] tour:font-semibold tour:text-accent max-sm:tour:col-start-2 max-sm:tour:row-start-1 max-sm:tour:mb-0 max-sm:tour:flex-wrap max-sm:tour:gap-y-0.5 max-sm:tour:self-end">
                      <span>{dict.experience.arriving}</span>
                      <span className="font-code text-[12px] font-medium text-muted">{stopOf}</span>
                    </p>
                    <p className="flex items-center gap-2.5 font-code text-[0.75rem] text-muted max-sm:tour:col-start-2 max-sm:tour:row-start-2 max-sm:tour:flex-col max-sm:tour:items-start max-sm:tour:gap-0 max-sm:tour:self-start">
                      <span>{copy.period}</span>
                      <span className="h-px w-[22px] bg-line-strong max-sm:tour:hidden" aria-hidden="true" />
                      <span>{copy.kind}</span>
                    </p>
                    <h3 className="mt-2 text-[1.15rem] leading-(--leading-tight) font-bold tracking-(--tracking-tight) tour:mt-1 max-sm:tour:col-span-full max-sm:tour:mt-1.5">
                      {copy.org}
                    </h3>
                    <p className="mt-2 text-[0.875rem] leading-[1.6] text-muted tour:mt-1 tour:line-clamp-2 tour:text-[0.82rem] tour:leading-[1.5] max-sm:tour:col-span-full max-sm:tour:mt-0 max-sm:tour:line-clamp-3 [html[data-locale=km]:not([data-tour=on])_&]:leading-[1.85]">
                      {copy.summary}
                    </p>
                    {/* My roles there: gray rounded rectangles, shaped like the small buttons. */}
                    <ul className="mt-3.5 flex list-none flex-wrap gap-2 p-0 tour:mt-2.5 tour:gap-1.5 max-sm:tour:hidden">
                      {copy.roles.map((role) => (
                        <li
                          key={role}
                          className="inline-flex h-8 items-center rounded-xl bg-fill px-3 text-[13px] leading-[1] font-medium whitespace-nowrap text-fg tour:h-[26px] tour:rounded-[9px] tour:px-2.5 tour:text-[12px]"
                        >
                          {role}
                        </li>
                      ))}
                    </ul>
                    <ol className={`max-sm:tour:col-span-full ${styles.route}`} aria-hidden="true">
                      {experience.map((other, i) => (
                        <li key={other.id} data-passed={i <= index || undefined} />
                      ))}
                    </ol>
                  </div>
                </article>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
