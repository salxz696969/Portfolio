"use client";

import { useEffect, useState } from "react";
import { profile } from "@/content/profile";
import type { Dictionary } from "@/i18n";
import { ContactForm } from "@/components/contact/ContactForm";
import { Icon } from "@/components/ui/Icon";
import { CheckIcon, CopyIcon } from "./glyphs";
import styles from "./Overlays.module.css";

const DIRECT = [
  { id: "email", icon: "mail", href: `mailto:${profile.email}`, value: profile.email },
  { id: "phone", icon: "phone", href: profile.phoneHref, value: profile.phoneDisplay },
] as const;

/** The contact form in a pop-up, so visitors can write without scrolling to the end. */
export function QuickContact({ dict }: { dict: Dictionary }) {
  const t = dict.quickContact;
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(null), 1600);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const copy = (id: string, value: string) => {
    navigator.clipboard?.writeText(value).then(
      () => setCopied(id),
      () => undefined,
    );
  };

  return (
    <div className={styles.quick}>
      <header className={styles.quickHead}>
        <p className={styles.kicker}>
          <span aria-hidden="true">{">"}</span> {dict.hero.contact.toLowerCase()}
        </p>
        <h2 className={styles.title}>{t.title}</h2>
        <p className={styles.lead}>{t.text}</p>
      </header>

      <ContactForm dict={dict} />

      <div className={styles.direct}>
        <h3 className={styles.sub}>{t.direct}</h3>
        <ul>
          {DIRECT.map((item) => (
            <li key={item.id}>
              <a href={item.href}>
                <Icon name={item.icon} size={18} />
                <span>{item.value}</span>
              </a>
              <button
                type="button"
                className={styles.copy}
                onClick={() => copy(item.id, item.value)}
                aria-label={`${t.copy}: ${dict.social[item.id]}`}
              >
                {copied === item.id ? <CheckIcon size={15} /> : <CopyIcon size={15} />}
                <span>{copied === item.id ? t.copied : t.copy}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
