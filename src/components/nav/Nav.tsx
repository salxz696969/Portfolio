"use client";

import { useEffect, useId, useRef, useState, type ComponentType } from "react";
import type { IconProps } from "@phosphor-icons/react";
import type { Dictionary } from "@/i18n";
import { useLocale } from "@/i18n/LocaleProvider";
import { useOpenOverlay } from "@/components/overlays/Overlays";
import type { Locale } from "@/i18n/config";
import { profile } from "@/content/profile";
import { experience } from "@/content/experience";
import { projects } from "@/content/projects";
import { stack } from "@/content/stack";
import { CHAPTER_EVENT, type ChapterDetail } from "@/scene/chapter";
import { Code, EnvelopeSimple, FileText, House, Path, Stack, TerminalWindow, User } from "@/components/ui/icons";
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

const SECTIONS: readonly {
  id: "home" | "about" | "stack" | "projects" | "experience" | "contact";
  Icon: ComponentType<IconProps>;
}[] = [
  { id: "home", Icon: House },
  { id: "about", Icon: User },
  { id: "stack", Icon: Stack },
  { id: "projects", Icon: Code },
  { id: "experience", Icon: Path },
  { id: "contact", Icon: EnvelopeSimple },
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
      {/* The bar spans the screen edge to edge while the section rail shows:
          the name starts on the rail's line and the buttons end as far from
          the right edge. It rises over the robot and the terminal dock while
          the appearance panel is open. */}
      <header
        className="fixed inset-x-0 top-0 z-(--z-nav) flex h-(--nav-h) items-center justify-between gap-6 px-(--gutter) text-(--cap-hover) has-[button[aria-expanded=true]]:z-[calc(var(--z-robot)_+_2)] lg:px-8 max-phone:gap-2.5 max-[380px]:px-4"
        data-tour-nav
      >
        {/* The wordmark and Terminal share a glass capsule. */}
        <div className="relative isolate flex min-w-0 items-center gap-5 before:pointer-events-none before:absolute before:-inset-x-2.5 before:-inset-y-1.5 before:-z-1 before:rounded-full before:glass max-sm:gap-3 max-phone:before:-inset-x-1">
          {/* The buttons never shrink: short of room, the wordmark clips with
              an ellipsis instead. On touch screens it takes taps over 44px
              through padding, because it clips its own overflow. */}
          <a
            className="min-w-0 shrink overflow-hidden font-[family-name:var(--font-mono),monospace] text-[1.15rem] font-medium text-ellipsis whitespace-nowrap max-phone:text-[1rem] max-[380px]:text-[0.95rem] coarse:-my-[9px] coarse:py-[9px]"
            href="#home"
            aria-label={dict.person.name}
          >
            <span className="text-(--cap-current)">~/</span>
            {/* A path, so English in every language, like the section names after it. */}
            sao-visal
            {active && active !== "home" && (
              <span className="max-xs:hidden">
                /<b className="[font-weight:inherit]">{active}</b>
                {parts[active] && <span className="text-(--cap-icon) max-[720px]:hidden">/{parts[active]}</span>}
              </span>
            )}
            <span className="animate-blink text-(--cap-current)">_</span>
          </a>
          {/* Small screens show the terminal icon with its tooltip. */}
          <a
            ref={terminalLink}
            className="btn btn-small shrink-0 max-sm:w-8 max-sm:p-0"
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
            <span className="font-[family-name:var(--site-font),sans-serif] max-sm:hidden">{dict.nav.tui}</span>
          </a>
        </div>
        <div className="flex shrink-0 items-center gap-2.5 max-phone:gap-1.5">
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
            className="btn btn-small btn-primary max-phone:w-8 max-phone:p-0 max-phone:[&_svg]:size-4"
            aria-haspopup="dialog"
            aria-label={dict.nav.cv}
            data-tooltip=""
            data-tooltip-side="below"
            onClick={() => openOverlay("cv")}
          >
            <FileText className="btn-glyph" />
            {/* Phones keep only the icon. */}
            <span className="max-phone:hidden">
              <StableLabel dict={dict} pick={(d) => d.nav.cv} />
            </span>
          </button>
        </div>
      </header>

      <nav className={styles.rail} aria-label={dict.nav.sections}>
        <ol>
          {SECTIONS.map(({ id, Icon }) => (
            <li key={id}>
              <a href={`#${id}`} aria-current={active === id ? "true" : undefined}>
                <span className={styles.tick}>
                  <span className={styles.label}>{dict.nav[id]}</span>
                </span>
                <Icon size={18} weight="regular" />
              </a>
            </li>
          ))}
        </ol>
      </nav>

      {/* Up to 900px the rail gives way to an iOS tab bar at the bottom: an
          icon over its name per section, the current one filled in the
          accent. It floats on glass above Safari's toolbar and the home
          indicator; --tabbar-space (globals.css) keeps other bottom-docked
          things above it, and the scene keeps its banners and bubble clear of
          it ([data-tour-tabbar]). */}
      <nav
        className="fixed inset-x-2.5 bottom-[calc(10px_+_env(safe-area-inset-bottom,0px))] z-(--z-nav) mx-auto grid h-[60px] max-w-[520px] grid-cols-6 rounded-[22px] px-1 glass lg:hidden"
        aria-label={dict.nav.sections}
        data-tour-tabbar
      >
        {SECTIONS.map(({ id, Icon }) => (
          <a
            key={id}
            href={`#${id}`}
            aria-current={active === id ? "true" : undefined}
            className="flex min-w-0 flex-col items-center justify-center gap-1 text-[10px] leading-none font-medium text-(--cap-icon) transition-colors duration-200 [-webkit-tap-highlight-color:transparent] active:opacity-60 aria-[current=true]:font-semibold aria-[current=true]:text-(--cap-current)"
          >
            <Icon size={24} weight={active === id ? "fill" : "regular"} />
            <span className="max-w-full truncate px-0.5">{dict.nav[id]}</span>
          </a>
        ))}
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
