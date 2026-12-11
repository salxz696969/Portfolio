"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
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
import { HeaderMenu } from "./HeaderMenu";
import { TabBar, type TabSection } from "./TabBar";
import { TerminalDock } from "./TerminalDock";
import styles from "./Nav.module.css";

/** Each language's name, written in that language. */
const LANGUAGES: readonly { id: Locale; label: string }[] = [
  { id: "en", label: "EN" },
  { id: "km", label: "ខ្មែរ" },
  { id: "ja", label: "日本語" },
];

/** How long a tapped rail item keeps the selection while the page scrolls to it. */
const RAIL_TAP_HOLD_MS = 2500;

const SECTIONS: readonly TabSection[] = [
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

  // The rail's selection pill on tablets, which moves like the phones' tab
  // bar's (TabBar.tsx): a tapped section holds it while the page scrolls
  // there, so it goes straight to it, and it stretches along the way.
  const rail = useRef<HTMLOListElement>(null);
  const railThumb = useRef<HTMLLIElement>(null);
  const [railTapped, setRailTapped] = useState<string | null>(null);
  if (railTapped && active === railTapped) setRailTapped(null);
  const railCurrent = railTapped ?? active;
  const railIndex = SECTIONS.findIndex((s) => s.id === railCurrent);
  const railPrevious = useRef(railIndex);

  const placeRailPill = useCallback(() => {
    const link = rail.current?.querySelectorAll<HTMLElement>("a")[railIndex];
    const li = link?.parentElement;
    if (li) railThumb.current?.style.setProperty("--pill-y", `${li.offsetTop}px`);
  }, [railIndex]);

  useLayoutEffect(placeRailPill, [placeRailPill]);

  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    const observer = new ResizeObserver(placeRailPill);
    observer.observe(el);
    return () => observer.disconnect();
  }, [placeRailPill]);

  useEffect(() => {
    if (!railTapped) return;
    const timer = window.setTimeout(() => setRailTapped(null), RAIL_TAP_HOLD_MS);
    return () => window.clearTimeout(timer);
  }, [railTapped]);

  useEffect(() => {
    const from = railPrevious.current;
    railPrevious.current = railIndex;
    const el = railThumb.current;
    if (!el || from < 0 || railIndex < 0 || from === railIndex) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const reach = Math.min(Math.abs(railIndex - from), 3);
    el.animate(
      { scale: ["1 1", `${1 - 0.05 * reach} ${1 + 0.14 * reach}`, "1 1"] },
      { duration: 420 + 40 * reach, easing: "cubic-bezier(0.3, 0, 0.2, 1)" },
    );
  }, [railIndex]);

  /** An iOS segmented control: the thumb slides under the current language. */
  const languageSwitch = (wide = false) => (
    <div
      className={wide ? `${styles.segmented} ${styles.wide}` : styles.segmented}
      role="group"
      aria-label={dict.nav.language}
      data-current={locale}
    >
      {LANGUAGES.map(({ id, label }) => (
        <button key={id} type="button" lang={id} aria-pressed={locale === id} onClick={() => setLocale(id)}>
          {label}
        </button>
      ))}
    </div>
  );

  return (
    <>
      {/* The bar spans the screen edge to edge while the section rail shows:
          the name starts on the rail's line and the buttons end as far from
          the right edge. It rises over the robot and the terminal dock while
          the appearance panel is open. */}
      <header
        className="fixed inset-x-0 top-0 z-(--z-nav) flex h-(--nav-h) items-center justify-between gap-6 px-(--gutter) text-(--cap-hover) has-[button[aria-expanded=true]]:z-[calc(var(--z-robot)_+_2)] phone:px-8 phone:max-lg:pl-[26px] max-phone:gap-2.5 max-[380px]:px-4"
        data-tour-nav
      >
        <div className="flex min-w-0 items-center gap-5 max-sm:gap-4">
          {/* The wordmark and the terminal button on a glass capsule as tall
              as the bar's buttons (32px) on every screen; it reaches past the
              text on the left, so the name itself starts on the rail's line. */}
          <span className="relative isolate flex h-8 min-w-0 items-center gap-2 before:pointer-events-none before:absolute before:inset-y-0 before:-left-2.5 before:-right-1 before:-z-1 before:rounded-full before:glass">
            {/* The buttons never shrink: short of room, the wordmark clips with
                an ellipsis instead. On touch screens it takes taps over 44px
                through padding, because it clips its own overflow. */}
            <a
              className="min-w-0 shrink overflow-hidden font-[family-name:var(--font-mono),monospace] text-[15px] font-medium text-ellipsis whitespace-nowrap coarse:-my-[9px] coarse:py-[9px]"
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
            {/* The terminal version: an icon in the capsule, with its tooltip. */}
            <a
              ref={terminalLink}
              className="relative inline-grid size-6 shrink-0 place-items-center rounded-full bg-[color-mix(in_srgb,var(--cap-icon)_12%,transparent)] text-(--cap-icon) transition-colors duration-200 hover:bg-[color-mix(in_srgb,var(--cap-icon)_20%,transparent)] hover:text-(--cap-current) aria-expanded:text-(--cap-current) coarse:after:absolute coarse:after:-inset-2.5"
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
              <TerminalWindow size={15} />
            </a>
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-2.5">
          {/* Phones keep the name, the CV and a "⋯" menu; the colours and the
              language move into that menu. */}
          <AppearancePicker dict={dict} className="max-phone:hidden" />
          <div className="max-phone:hidden">{languageSwitch()}</div>
          <button
            type="button"
            className="btn btn-small btn-primary"
            aria-haspopup="dialog"
            aria-label={dict.nav.cv}
            data-tooltip=""
            data-tooltip-side="below"
            onClick={() => openOverlay("cv")}
          >
            <FileText className="btn-glyph" />
            <StableLabel dict={dict} pick={(d) => d.nav.cv} />
          </button>
          <HeaderMenu
            dict={dict}
            className="phone:hidden"
            language={languageSwitch(true)}
            onTerminal={() => setTerminalOpen(true)}
          />
        </div>
      </header>

      <nav className={styles.rail} aria-label={dict.nav.sections}>
        <ol ref={rail}>
          {/* Tablets' selection pill (Nav.module.css). */}
          <li ref={railThumb} className={styles.thumb} data-shown={railIndex >= 0 || undefined} aria-hidden="true" />
          {SECTIONS.map(({ id, Icon }) => (
            <li key={id}>
              <a
                href={`#${id}`}
                aria-current={railCurrent === id ? "true" : undefined}
                onClick={() => setRailTapped(id)}
              >
                <span className={styles.tick}>
                  <span className={styles.label}>{dict.nav[id]}</span>
                </span>
                <Icon size={18} weight="regular" />
              </a>
            </li>
          ))}
        </ol>
      </nav>
      {/* Up to 520px the rail gives way to an iOS tab bar at the bottom. */}
      <TabBar dict={dict} sections={SECTIONS} active={active} />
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
