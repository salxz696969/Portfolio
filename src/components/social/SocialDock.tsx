"use client";

import { useEffect, useState } from "react";
import type { SocialId } from "@/content/profile";
import type { Dictionary } from "@/i18n";
import { SocialLinks } from "./SocialLinks";

/** Email opens the quick message panel; the phone number stays in the contact section. */
const DOCK_LINKS: readonly SocialId[] = ["github", "linkedin", "email"];

/**
 * Fixed social links on the right edge, shown once the hero's own links scroll
 * away and hidden again once the contact section's links scroll in. Its links
 * take the capsule colours (--cap-*), as the rail's do.
 */
export function SocialDock({ dict }: { dict: Dictionary }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // The dock only shows above 1100px (max-xl:hidden): narrower screens skip
    // the layout read on every scroll.
    const wide = window.matchMedia("(min-width: 1101px)");
    const onScroll = () => {
      const contact = document.getElementById("contact");
      const atContact = !!contact && contact.getBoundingClientRect().top < window.innerHeight * 0.5;
      setVisible(window.scrollY > window.innerHeight * 0.6 && !atContact);
    };
    const watch = () => {
      window.removeEventListener("scroll", onScroll);
      if (!wide.matches) return;
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
    };
    watch();
    wide.addEventListener("change", watch);
    return () => {
      wide.removeEventListener("change", watch);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <aside
      className="invisible fixed right-[26px] bottom-[94px] z-(--z-nav) flex translate-y-4 flex-col items-center opacity-0 transition-[opacity,translate,visibility] duration-400 data-visible:visible data-visible:translate-y-0 data-visible:opacity-100 max-xl:hidden [&_a]:text-(--cap-icon) [&_a]:[--mail-blend:var(--cap-fold-blend)] [&_a]:[--mail-fold:var(--cap-fold)] [&_a:hover]:text-(--cap-hover)"
      data-visible={visible || undefined}
      aria-hidden={!visible}
    >
      {/* The capsule extends past the list without shifting its links. */}
      <SocialLinks
        dict={dict}
        variant="icons"
        only={DOCK_LINKS}
        className="relative isolate before:pointer-events-none before:absolute before:inset-x-0 before:-inset-y-1 before:-z-1 before:rounded-[20px] before:glass"
      />
    </aside>
  );
}
