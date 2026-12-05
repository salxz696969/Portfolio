"use client";

import { useEffect, useState } from "react";
import type { SocialId } from "@/content/profile";
import type { Dictionary } from "@/i18n";
import { SocialLinks } from "./SocialLinks";
import styles from "./SocialDock.module.css";

/** Email opens the quick message panel; the phone number stays in the contact section. */
const DOCK_LINKS: readonly SocialId[] = ["github", "linkedin", "email"];

/**
 * Fixed social links on the right edge, shown once the hero's own links scroll
 * away and hidden again once the contact section's links scroll in.
 */
export function SocialDock({ dict }: { dict: Dictionary }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const contact = document.getElementById("contact");
      const atContact = !!contact && contact.getBoundingClientRect().top < window.innerHeight * 0.5;
      setVisible(window.scrollY > window.innerHeight * 0.6 && !atContact);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <aside className={styles.dock} data-visible={visible || undefined} aria-hidden={!visible}>
      <SocialLinks dict={dict} variant="icons" only={DOCK_LINKS} />
    </aside>
  );
}
