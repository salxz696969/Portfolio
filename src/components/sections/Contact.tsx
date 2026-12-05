"use client";

import { isPreviewId, socialLinks } from "@/content/profile";
import type { Dictionary } from "@/i18n";
import { ContactForm } from "@/components/contact/ContactForm";
import { usePreviewClick } from "@/components/overlays/Overlays";
import { Icon } from "@/components/ui/Icon";
import { SectionTitle } from "@/components/ui/SectionTitle";
import styles from "./Contact.module.css";

export function Contact({ dict }: { dict: Dictionary }) {
  const t = dict.contact;
  const previewClick = usePreviewClick();
  return (
    <section id="contact" className={styles.contact} aria-labelledby="contact-title">
      <div className={`container ${styles.grid}`}>
        <div className={styles.anchor} data-tour-anchor="contact" />
        <div>
          <SectionTitle number={5} id="contact-title">
            {t.title}
          </SectionTitle>
          <p className={styles.heading}>{t.heading}</p>
          <p className={styles.text}>{t.text}</p>

          <ContactForm dict={dict} />

          <ul className={styles.list}>
            {socialLinks.map((link) => (
              <li key={link.id} className={link.id === "email" ? styles.wide : undefined}>
                <a
                  href={link.href}
                  {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  {...(isPreviewId(link.id)
                    ? { onClick: previewClick(link.id), "aria-haspopup": "dialog" as const }
                    : {})}
                >
                  <Icon name={link.icon} size={20} />
                  <span>
                    <small>{dict.social[link.id]}</small>
                    {/* A long handle (the email) may only break before its "@". */}
                    <b>
                      {link.handle.split("@").map((part, i) => (
                        <span key={i}>
                          {i > 0 && <wbr />}
                          {i > 0 && "@"}
                          {part}
                        </span>
                      ))}
                    </b>
                  </span>
                </a>
              </li>
            ))}
            <li>
              <div className={styles.static}>
                <Icon name="pin" size={20} />
                <span>
                  <small>{t.locationLabel}</small>
                  <b>{dict.person.location}</b>
                </span>
              </div>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
