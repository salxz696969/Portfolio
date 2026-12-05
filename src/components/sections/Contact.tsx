import { socialLinks, type SocialId } from "@/content/profile";
import type { Dictionary } from "@/i18n";
import { ContactForm } from "@/components/contact/ContactForm";
import { Icon } from "@/components/ui/Icon";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { Phone } from "@/components/ui/icons";
import type { ReactNode } from "react";
import styles from "./Contact.module.css";

/**
 * Each link's logo: GitHub's and LinkedIn's marks, Gmail's own logo
 * (public/brand/gmail.svg) and a handset on iOS's green Phone tile.
 */
const LOGOS: Record<SocialId, ReactNode> = {
  github: <Icon name="github" inline className={styles.github} />,
  linkedin: <Icon name="linkedin" brand inline />,
  // eslint-disable-next-line @next/next/no-img-element -- a static export: no image optimiser
  email: <img className={styles.gmail} src="/brand/gmail.svg" alt="" />,
  phone: (
    <span className={styles.phone}>
      <Phone />
    </span>
  ),
};

/**
 * Contact: the message form in iOS filled fields, then a gray button per
 * link, like the hero's GitHub and LinkedIn buttons.
 */
export function Contact({ dict }: { dict: Dictionary }) {
  const t = dict.contact;
  return (
    <section id="contact" className={styles.contact} aria-labelledby="contact-title">
      <div className={`container ${styles.grid}`}>
        <div className={styles.anchor} data-tour-anchor="contact" />
        <div className={styles.body}>
          <SectionTitle number={5} id="contact-title">
            {t.title}
          </SectionTitle>

          <div className={styles.form}>
            <ContactForm dict={dict} />
          </div>

          <ul className={styles.links} aria-label={dict.social.listLabel}>
            {socialLinks.map((link) => (
              <li key={link.id}>
                <a
                  className="btn btn-ghost"
                  href={link.href}
                  title={dict.social[link.id]}
                  {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                >
                  {LOGOS[link.id]}
                  <span className={styles.handle}>{link.handle}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
