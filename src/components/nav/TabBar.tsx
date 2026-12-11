"use client";

import { useEffect, useRef, useState, type ComponentType, type CSSProperties } from "react";
import type { IconProps } from "@phosphor-icons/react";
import type { Dictionary } from "@/i18n";
import styles from "./TabBar.module.css";

export type TabSection = {
  id: "home" | "about" | "stack" | "projects" | "experience" | "contact";
  Icon: ComponentType<IconProps>;
};

/** How long a tapped tab keeps the selection while the page scrolls to it. */
const TAP_HOLD_MS = 2500;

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
      className={`fixed inset-x-4 bottom-[calc(10px_+_env(safe-area-inset-bottom,0px))] z-(--z-nav) mx-auto grid h-[62px] max-w-[480px] rounded-full glass lg:hidden ${styles.bar}`}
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
          <Icon size={26} weight={current === id ? "fill" : "regular"} />
          <span className="max-w-full truncate px-0.5">{dict.nav[id]}</span>
        </a>
      ))}
    </nav>
  );
}
