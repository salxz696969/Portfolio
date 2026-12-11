"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ComponentType, type CSSProperties } from "react";
import type { IconProps } from "@phosphor-icons/react";
import type { Dictionary } from "@/i18n";
import styles from "./TabBar.module.css";

export type TabSection = {
  id: "home" | "about" | "stack" | "projects" | "experience" | "contact";
  Icon: ComponentType<IconProps>;
};

/** How long a tapped tab keeps the selection while the page scrolls to it. */
const TAP_HOLD_MS = 2500;
/** Room between the bar's rim and the pill (TabBar.module.css `padding`). */
const BAR_PAD = 3;
/** Room either side of the current tab's name inside the pill. */
const PILL_PAD = 10;
/** How far the pill may reach past its tab into the gaps beside it. */
const PILL_REACH = 8;

/**
 * The phones' section links (up to 900px, where the rail is hidden), shaped
 * like iOS 26's tab bar: a floating frosted capsule, each section an icon over
 * its name, and a rounded selection pill behind the current one that glides to
 * the next with a spring, stretching as it goes. The scene keeps its pop-ups
 * above it ([data-tour-tabbar]); --tabbar-space (globals.css) is its room.
 */
export function TabBar({ dict, sections, active }: { dict: Dictionary; sections: readonly TabSection[]; active: string | null }) {
  const thumb = useRef<HTMLSpanElement>(null);
  /** A tapped tab holds the selection until the page reaches it, so the pill
      goes straight there instead of stepping through the sections between. */
  const [tapped, setTapped] = useState<string | null>(null);
  // Reached: let go (during render, so the pill never steps back first).
  if (tapped && active === tapped) setTapped(null);
  const current = tapped ?? active;
  const index = sections.findIndex((s) => s.id === current);
  const previous = useRef(index);
  const bar = useRef<HTMLElement>(null);

  // The pill fits the current tab's name with room either side, as native
  // pills do, so a long name ("Experience") never touches its edges: at least
  // the tab's width, reaching a little into the gaps beside it if need be,
  // and never past the bar's ends.
  const place = useCallback(() => {
    const el = thumb.current;
    const tab = bar.current?.querySelectorAll<HTMLElement>("a")[index];
    if (!el || !bar.current || !tab) return;
    const cell = tab.offsetWidth;
    const text = tab.querySelector("span")?.scrollWidth ?? 0;
    const width = Math.min(Math.max(cell, text + PILL_PAD * 2), cell + PILL_REACH * 2);
    const x = Math.min(Math.max(tab.offsetLeft + (cell - width) / 2, BAR_PAD), bar.current.clientWidth - BAR_PAD - width);
    el.style.setProperty("--pill-w", `${width.toFixed(1)}px`);
    el.style.setProperty("--pill-x", `${x.toFixed(1)}px`);
  }, [index]);

  useLayoutEffect(place, [place, dict]);

  useEffect(() => {
    const el = bar.current;
    if (!el) return;
    const observer = new ResizeObserver(place);
    observer.observe(el);
    // The names change width once the web fonts arrive.
    void document.fonts.ready.then(place);
    return () => observer.disconnect();
  }, [place]);

  useEffect(() => {
    if (!tapped) return;
    const timer = window.setTimeout(() => setTapped(null), TAP_HOLD_MS);
    return () => window.clearTimeout(timer);
  }, [tapped]);

  // The liquid stretch: wide and flat mid-glide, more the further it goes.
  useEffect(() => {
    const from = previous.current;
    previous.current = index;
    const el = thumb.current;
    if (!el || from < 0 || index < 0 || from === index) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const reach = Math.min(Math.abs(index - from), 3);
    el.animate(
      { scale: ["1 1", `${1 + 0.14 * reach} ${1 - 0.05 * reach}`, "1 1"] },
      { duration: 420 + 40 * reach, easing: "cubic-bezier(0.3, 0, 0.2, 1)" },
    );
  }, [index]);

  return (
    <nav
      ref={bar}
      className={`fixed inset-x-3 bottom-[calc(8px_+_env(safe-area-inset-bottom,0px))] z-(--z-nav) mx-auto grid h-[54px] phone:max-w-[440px] rounded-full glass lg:hidden ${styles.bar}`}
      style={{ "--tabs": sections.length, "--tab": Math.max(index, 0) } as CSSProperties}
      aria-label={dict.nav.sections}
      data-tour-tabbar
    >
      <span ref={thumb} className={styles.thumb} data-shown={index >= 0 || undefined} aria-hidden="true" />
      {sections.map(({ id, Icon }) => (
        <a
          key={id}
          href={`#${id}`}
          aria-current={current === id ? "true" : undefined}
          className={styles.tab}
          onClick={() => setTapped(id)}
        >
          <Icon size={22} weight={current === id ? "fill" : "regular"} />
          {/* A name may spill a few pixels into the gaps beside its tab. */}
          <span className="max-w-[calc(100%_+_12px)] truncate">{dict.nav[id]}</span>
        </a>
      ))}
    </nav>
  );
}
