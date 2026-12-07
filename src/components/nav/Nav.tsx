"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { Dictionary } from "@/i18n";
import { useLocale } from "@/i18n/LocaleProvider";
import { useOpenOverlay } from "@/components/overlays/Overlays";
import type { Locale } from "@/i18n/config";
import { profile } from "@/content/profile";
import { experience } from "@/content/experience";
import { projects } from "@/content/projects";
import { stack } from "@/content/stack";
import { CHAPTER_EVENT, type ChapterDetail } from "@/scene/chapter";
import { Code, EnvelopeSimple, FileText, Path, Stack, TerminalWindow, User } from "@/components/ui/icons";
import { StableLabel } from "@/components/ui/StableLabel";
import { AppearancePicker } from "./AppearancePicker";
import { TerminalDock } from "./TerminalDock";
import styles from "./Nav.module.css";

/** Each language's name, written in that language. */
const LANGUAGES: readonly { id: Locale; label: string }[] = [
  { id: "en", label: "EN" },
  { id: "km", label: "ខ្មែរ" },
  { id: "ja", label: "日本語" },
];

const SECTIONS: readonly { id: "home" | "about" | "stack" | "projects" | "experience" | "contact"; icon: ReactNode }[] = [
  { id: "home", icon: <Code size={18} weight="regular" /> },
  { id: "about", icon: <User size={18} weight="regular" /> },
  { id: "stack", icon: <Stack size={18} weight="regular" /> },
  { id: "projects", icon: <Code size={18} weight="regular" /> },
  { id: "experience", icon: <Path size={18} weight="regular" /> },
  { id: "contact", icon: <EnvelopeSimple size={18} weight="regular" /> },
];

/**
 * The top bar (name and the terminal version on the left; language and CV on
 * the right) and the section links, which run down the left edge. The name
 * is a path that follows the page: `~/sao-visal/<section>/<part>`, the part
 * being the stack group, project folder or experience stop in view.
 */
export function Nav({ dict }: { dict: Dictionary }) {
  const { locale, setLocale } = useLocale();
  const openOverlay = useOpenOverlay();
  const terminalId = useId();
  const terminalLink = useRef<HTMLAnchorElement>(null);
  const [terminalOpen, setTerminalOpen] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  /** The part of each section in view, by section id. */
  const [parts, setParts] = useState<Record<string, string>>({});

  useEffect(() => {
    // A section is "current" while it crosses the middle of the viewport.
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) setActive(entry.target.id);
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    for (const { id } of SECTIONS) {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    }

    // Projects scroll past normally: the one crossing the middle is the part.
    const items = [...document.querySelectorAll("[data-tour-project]")];
    const projectObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const project = projects[items.indexOf(entry.target)];
          if (entry.isIntersecting && project) setParts((p) => ({ ...p, projects: project.folder }));
        }
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    for (const item of items) projectObserver.observe(item);

    // The pinned sections' parts come from the scene.
    const onChapter = (event: Event) => {
      const { section, index } = (event as CustomEvent<ChapterDetail>).detail;
      const part = section === "stack" ? stack[index]?.id : experience[index]?.id;
      setParts((p) => ({ ...p, [section]: part ?? "" }));
    };
    window.addEventListener(CHAPTER_EVENT, onChapter);

    return () => {
      window.removeEventListener(CHAPTER_EVENT, onChapter);
      observer.disconnect();
      projectObserver.disconnect();
    };
  }, []);

  // The rail's ticks are hairlines. At display scaling like 120% or 125% a CSS
  // pixel is a fraction more than a screen pixel, so a 1px line drew 1 or 2
  // pixels thick depending on where it landed. --hair is a whole number of
  // screen pixels instead (2, or 4 on 2x displays), kept up to date as zoom or
  // the display changes.
  useEffect(() => {
    const root = document.documentElement;
    let query: MediaQueryList | null = null;
    const update = () => {
      const ratio = window.devicePixelRatio || 1;
      root.style.setProperty("--hair", `${(2 * Math.max(1, Math.floor(ratio))) / ratio}px`);
      query?.removeEventListener("change", update);
      query = window.matchMedia(`(resolution: ${ratio}dppx)`);
      query.addEventListener("change", update);
    };
    update();
    return () => {
      query?.removeEventListener("change", update);
      root.style.removeProperty("--hair");
    };
  }, []);

  return (
    <>
      <header className={styles.bar} data-tour-nav>
        <div className={styles.start}>
          <a className={styles.brand} href="#home" aria-label={dict.person.name}>
            <span className={styles.prompt}>~/</span>
            {/* A path, so English in every language, like the section names after it. */}
            sao-visal
            {active && active !== "home" && (
              <span className={styles.crumb}>
                /<b>{active}</b>
                {parts[active] && <span className={styles.part}>/{parts[active]}</span>}
              </span>
            )}
            <span className={styles.cursor}>_</span>
          </a>
          <a
            ref={terminalLink}
            className={`btn btn-small ${styles.tui}`}
            href={profile.tuiUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={dict.nav.tuiHint}
            aria-expanded={terminalOpen}
            aria-controls={terminalOpen ? terminalId : undefined}
            data-tooltip={terminalOpen ? undefined : ""}
            data-tooltip-side="below"
            onClick={(event) => {
              if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
              event.preventDefault();
              setTerminalOpen((open) => !open);
            }}
          >
            <TerminalWindow className="btn-glyph" />
            <span className={styles.tuiLabel}>{dict.nav.tui}</span>
          </a>
        </div>
        <div className={styles.actions}>
          <AppearancePicker dict={dict} />
          {/* An iOS segmented control: the thumb slides under the current language. */}
          <div className={styles.segmented} role="group" aria-label={dict.nav.language} data-current={locale}>
            {LANGUAGES.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                lang={id}
                aria-pressed={locale === id}
                onClick={() => setLocale(id)}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            className={`btn btn-small btn-primary ${styles.cv}`}
            aria-haspopup="dialog"
            aria-label={dict.nav.cv}
            data-tooltip=""
            data-tooltip-side="below"
            onClick={() => openOverlay("cv")}
          >
            <FileText className="btn-glyph" />
            <span className={styles.cvLabel}>
              <StableLabel dict={dict} pick={(d) => d.nav.cv} />
            </span>
          </button>
        </div>
      </header>

      <nav className={styles.rail} aria-label={dict.nav.sections}>
        <ol>
          {SECTIONS.map(({ id, icon }) => (
            <li key={id}>
              <a href={`#${id}`} aria-current={active === id ? "true" : undefined}>
                <span className={styles.tick}>
                  <span className={styles.label}>{dict.nav[id]}</span>
                </span>
                {icon}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      {terminalOpen && (
        <TerminalDock
          id={terminalId}
          dict={dict}
          onClose={() => {
            setTerminalOpen(false);
            terminalLink.current?.focus();
          }}
        />
      )}
    </>
  );
}
