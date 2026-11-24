"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { localePath, type Dictionary, type Locale } from "@/i18n";
import styles from "./Nav.module.css";

const SECTIONS = ["about", "stack", "experience", "contact"] as const;

interface NavProps {
  dict: Dictionary;
  locale: Locale;
}

export function Nav({ dict, locale }: NavProps) {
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
    for (const id of SECTIONS) {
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

  const other: Locale = locale === "en" ? "km" : "en";

  return (
    <header className={styles.nav} data-scrolled={scrolled || undefined} data-tour-nav>
      <a className={styles.brand} href="#home" aria-label={dict.person.name}>
        <span className={styles.tilde}>~/</span>visal<span className={styles.cursor}>_</span>
      </a>
      <nav className={styles.links} aria-label={dict.nav.sections}>
        <ul>
          {SECTIONS.map((id) => (
            <li key={id}>
              <a href={`#${id}`} aria-current={active === id ? "true" : undefined}>
                {dict.nav[id]}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className={styles.actions}>
        <Link
          className={styles.lang}
          href={localePath[other]}
          hrefLang={other}
          lang={other}
          aria-label={dict.nav.switchAria}
        >
          {dict.nav.switchLabel}
        </Link>
        <a className="btn btn-small btn-primary" href="#contact">
          {dict.nav.cta}
        </a>
      </div>
    </header>
  );
}
