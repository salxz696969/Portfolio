"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { Dictionary } from "@/i18n";
import { useLocale } from "@/i18n/LocaleProvider";
import { useOpenOverlay } from "@/components/overlays/Overlays";
import type { Locale } from "@/i18n/config";
import { ChatIcon, DocFillIcon, LayersIcon, RouteIcon, UserIcon } from "@/components/overlays/glyphs";
import { StableLabel } from "@/components/ui/StableLabel";
import styles from "./Nav.module.css";

/** Each language's name, written in that language. */
const LANGUAGES: readonly { id: Locale; label: string }[] = [
  { id: "en", label: "EN" },
  { id: "km", label: "ខ្មែរ" },
];

/** Typed terminal glyph, in place of a drawn icon. */
function Typed({ text }: { text: string }) {
  return (
    <span className={styles.glyph} aria-hidden="true">
      {text}
    </span>
  );
}

const SECTIONS: readonly { id: "home" | "about" | "stack" | "projects" | "experience" | "contact"; icon: ReactNode }[] = [
  { id: "home", icon: <Typed text="~/" /> },
  { id: "about", icon: <UserIcon size={18} /> },
  { id: "stack", icon: <LayersIcon size={18} /> },
  { id: "projects", icon: <Typed text="</>" /> },
  { id: "experience", icon: <RouteIcon size={18} /> },
  { id: "contact", icon: <ChatIcon size={18} /> },
];

/**
 * The top bar (name on the left; language and CV on the right) and the
 * section links, which run down the left edge.
 */
export function Nav({ dict }: { dict: Dictionary }) {
  const { locale, setLocale } = useLocale();
  const openOverlay = useOpenOverlay();
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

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

    return () => {
      window.removeEventListener("scroll", onScroll);
      observer.disconnect();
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
      <header className={styles.bar} data-scrolled={scrolled || undefined} data-tour-nav>
        <a className={styles.brand} href="#home" aria-label={dict.person.name}>
          <span className={styles.prompt}>~/</span>
          {dict.nav.brand}
          <span className={styles.cursor}>_</span>
        </a>
        <div className={styles.actions}>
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
            onClick={() => openOverlay("cv")}
          >
            <DocFillIcon size={14} />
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
    </>
  );
}
