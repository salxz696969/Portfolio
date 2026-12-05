import { socialLinks } from "@/content/profile";
import type { Dictionary } from "@/i18n";
import { ContactDesignPicker } from "@/components/contact/ContactDesignPicker";
import { ContactForm } from "@/components/contact/ContactForm";
import { Icon, logoColor } from "@/components/ui/Icon";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { CaretRight, MapPin } from "@/components/ui/icons";
import type { CSSProperties, ReactNode } from "react";
import styles from "./Contact.module.css";

/** A long handle (the email) may only break before its "@". */
function Handle({ text }: { text: string }) {
  return text.split("@").map((part, i) => (
    <span key={i}>
      {i > 0 && <wbr />}
      {i > 0 && "@"}
      {part}
    </span>
  ));
}

const linkProps = (external: boolean) =>
  external ? { target: "_blank", rel: "noopener noreferrer" } : {};

const tint = (icon: string) => ({ "--tag": logoColor(icon) }) as CSSProperties;

/**
 * Candidate designs, until one is picked (`data-design`, switched by the
 * dev-only picker): each design shows one of the link lists below and hides
 * the others.
 * - bento: flat tiles like About, the email the one solid tile.
 * - list: an iOS grouped list beside the form.
 * - pills: tinted pills like the project tags, under the form.
 * - card: the form in a flat card like the message pop-up, with direct buttons.
 * - current: the outlined cards.
 */
export function Contact({ dict }: { dict: Dictionary }) {
  const t = dict.contact;
  const location = (icon: ReactNode) => (
    <>
      {icon}
      <span>
        <small>{t.locationLabel}</small>
        <b>{dict.person.location}</b>
      </span>
    </>
  );

  return (
    <section
      id="contact"
      className={styles.contact}
      aria-labelledby="contact-title"
      data-design="bento"
    >
      {process.env.NODE_ENV !== "production" && <ContactDesignPicker />}
      <div className={`container ${styles.grid}`}>
        <div className={styles.anchor} data-tour-anchor="contact" />
        <div className={styles.body}>
          <SectionTitle number={5} id="contact-title">
            {t.title}
          </SectionTitle>
          <p className={styles.where}>
            <MapPin className="btn-glyph" />
            {dict.person.location}
          </p>
          <p className={styles.heading}>{t.heading}</p>
          <p className={styles.text}>{t.text}</p>

          <div className={styles.main}>
            <div className={styles.formBox}>
              <ContactForm dict={dict} />
              <div className={styles.buttons}>
                {socialLinks.map((link) => (
                  <a
                    key={link.id}
                    className="btn btn-small btn-ghost"
                    href={link.href}
                    {...linkProps(link.external)}
                  >
                    <Icon name={link.icon} inline />
                    {dict.social[link.id]}
                  </a>
                ))}
              </div>
            </div>

            {/* bento and current */}
            <ul className={styles.tiles}>
              {socialLinks.map((link) => (
                <li key={link.id} data-id={link.id}>
                  <a href={link.href} {...linkProps(link.external)}>
                    <Icon name={link.icon} size={20} />
                    <span>
                      <small>{dict.social[link.id]}</small>
                      <b>
                        <Handle text={link.handle} />
                      </b>
                    </span>
                  </a>
                </li>
              ))}
              <li data-id="location">
                <div>{location(<Icon name="pin" size={20} />)}</div>
              </li>
            </ul>

            {/* list */}
            <ul className={styles.rows}>
              {socialLinks.map((link) => (
                <li key={link.id}>
                  <a href={link.href} {...linkProps(link.external)}>
                    <span className={styles.mark} style={tint(link.icon)}>
                      <Icon name={link.icon} size={18} />
                    </span>
                    <span className={styles.rowText}>
                      <small>{dict.social[link.id]}</small>
                      <b>
                        <Handle text={link.handle} />
                      </b>
                    </span>
                    <CaretRight className={styles.chevron} weight="bold" />
                  </a>
                </li>
              ))}
              <li>
                <div>
                  <span className={styles.mark}>
                    <Icon name="pin" size={18} />
                  </span>
                  <span className={styles.rowText}>
                    <small>{t.locationLabel}</small>
                    <b>{dict.person.location}</b>
                  </span>
                </div>
              </li>
            </ul>

            {/* pills */}
            <ul className={styles.pills}>
              {socialLinks.map((link) => (
                <li key={link.id} style={tint(link.icon)}>
                  <a href={link.href} {...linkProps(link.external)} title={dict.social[link.id]}>
                    <span className={styles.pillMark}>
                      <Icon name={link.icon} size={18} brand={link.icon !== "mail" && link.icon !== "phone"} />
                    </span>
                    <span>{link.handle}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
