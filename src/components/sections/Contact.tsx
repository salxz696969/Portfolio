import { socialLinks } from "@/content/profile";
import type { Dictionary } from "@/i18n";
import { ContactForm } from "@/components/contact/ContactForm";
import { LinkLogo } from "@/components/contact/LinkLogo";
import { SectionTitle } from "@/components/ui/SectionTitle";
import styles from "./Contact.module.css";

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
                  data-tooltip={`${dict.social[link.id]}: ${link.handle}`}
                  {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                >
                  <LinkLogo id={link.id} />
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
