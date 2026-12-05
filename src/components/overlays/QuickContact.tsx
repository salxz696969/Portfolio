"use client";

import { profile } from "@/content/profile";
import type { Dictionary } from "@/i18n";
import { ContactForm } from "@/components/contact/ContactForm";
import { Icon } from "@/components/ui/Icon";
import { MessageFillIcon } from "./glyphs";
import styles from "./Overlays.module.css";

/** The message form in a pop-up card, so visitors can write without scrolling to the end. */
export function QuickContact({ dict }: { dict: Dictionary }) {
  const t = dict.quickContact;

  return (
    <div className={styles.quick}>
      <header className={styles.quickHead}>
        <span className={styles.quickIcon} aria-hidden="true">
          <MessageFillIcon size={28} />
        </span>
        <h2 className={styles.title}>{t.title}</h2>
      </header>

      <ContactForm dict={dict} variant="panel" />

      <div className={styles.direct}>
        <a className="btn btn-ghost" href={`mailto:${profile.email}`}>
          <Icon name="mail" size={16} />
          {dict.social.email}
        </a>
        <a className="btn btn-ghost" href={profile.phoneHref}>
          <Icon name="phone" size={15} />
          {t.call}
        </a>
      </div>
    </div>
  );
}
