import { socialLinks } from "@/content/profile";
import type { Dictionary } from "@/i18n";
import { ContactForm } from "@/components/contact/ContactForm";
import { Icon } from "@/components/ui/Icon";
import { SectionTitle } from "@/components/ui/SectionTitle";
import styles from "./Contact.module.css";

export function Contact({ dict }: { dict: Dictionary }) {
  const t = dict.contact;
  return (
    <section id="contact" className={styles.contact} aria-labelledby="contact-title">
      <div className={`container ${styles.grid}`}>
        <div className={styles.anchor} data-tour-anchor="contact" />
        <div>
          <SectionTitle number={4} id="contact-title">
            {t.title}
          </SectionTitle>
          <p className={styles.heading}>{t.heading}</p>
          <p className={styles.text}>{t.text}</p>

          <ContactForm dict={dict} />

          <ul className={styles.list}>
            {socialLinks.map((link) => (
              <li key={link.id}>
                <a
                  href={link.href}
                  {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                >
                  <Icon name={link.icon} size={20} />
                  <span>
                    <small>{dict.social[link.id]}</small>
                    <b>{link.handle}</b>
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
