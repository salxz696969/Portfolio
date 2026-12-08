"use client";

import { socialLinks, type SocialId } from "@/content/profile";
import type { Dictionary } from "@/i18n";
import { ContactForm } from "@/components/contact/ContactForm";
import { LinkLogo } from "@/components/contact/LinkLogo";
import styles from "./Overlays.module.css";

const ORDER: readonly SocialId[] = ["email", "phone", "linkedin", "github"];
const LINKS = ORDER.map((id) => socialLinks.find((link) => link.id === id)!);

/** The message form in a pop-up, so visitors can write without scrolling to the end. */
export function QuickContact({ dict }: { dict: Dictionary }) {
  return (
    <div className={styles.links}>
      <h2 className={styles.title}>{dict.quickContact.title}</h2>
      <ContactForm dict={dict} variant="panel" />
      <ul className={styles.linkGrid} aria-label={dict.social.listLabel}>
        {LINKS.map(({ id, href, handle, external }) => (
          <li key={id}>
            <a
              className="btn btn-ghost"
              href={href}
              data-tooltip={handle}
              target={external ? "_blank" : undefined}
              rel={external ? "noopener noreferrer" : undefined}
            >
              <LinkLogo id={id} />
              {id === "phone" ? dict.quickContact.call : dict.social[id]}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
