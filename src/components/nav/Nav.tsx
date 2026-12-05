"use client";

import { useEffect, useState } from "react";
import type { Dictionary } from "@/i18n";
import { useLocale } from "@/i18n/LocaleProvider";
import { useOpenOverlay } from "@/components/overlays/Overlays";
import {
  BriefcaseIcon,
  ChatIcon,
  FileIcon,
  FolderIcon,
  LayersIcon,
  UserIcon,
} from "@/components/overlays/glyphs";
import styles from "./Nav.module.css";

const SECTIONS = [
  { id: "about", Glyph: UserIcon },
  { id: "stack", Glyph: LayersIcon },
  { id: "projects", Glyph: FolderIcon },
  { id: "experience", Glyph: BriefcaseIcon },
  { id: "contact", Glyph: ChatIcon },
] as const;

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
    const hero = document.getElementById("home");
    if (hero) observer.observe(hero);

    return () => {
      window.removeEventListener("scroll", onScroll);
      observer.disconnect();
    };
  }, []);

  const other = locale === "en" ? "km" : "en";

  return (
    <>
      <header className={styles.bar} data-scrolled={scrolled || undefined} data-tour-nav>
        <a className={styles.brand} href="#home" aria-label={dict.person.name}>
          <span className={styles.prompt}>~/</span>sao-visal<span className={styles.cursor}>_</span>
        </a>
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.lang}
            lang={other}
            aria-label={dict.nav.switchAria}
            onClick={() => setLocale(other)}
          >
            {dict.nav.switchLabel}
          </button>
          <button
            type="button"
            className="btn btn-small btn-ghost"
            aria-haspopup="dialog"
            onClick={() => openOverlay("cv")}
          >
            <FileIcon />
            {dict.nav.cv}
          </button>
        </div>
      </header>

      <nav className={styles.rail} aria-label={dict.nav.sections}>
        <ol>
          {SECTIONS.map(({ id, Glyph }) => (
            <li key={id}>
              <a href={`#${id}`} aria-current={active === id ? "true" : undefined}>
                <Glyph size={18} />
                <span className={styles.label}>{dict.nav[id]}</span>
              </a>
            </li>
          ))}
        </ol>
      </nav>
    </>
  );
}
