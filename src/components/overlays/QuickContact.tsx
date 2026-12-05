"use client";

import { useId } from "react";
import { profile, socialLinks, type SocialId } from "@/content/profile";
import type { Dictionary } from "@/i18n";
import { ContactForm } from "@/components/contact/ContactForm";
import { LinkLogo } from "@/components/contact/LinkLogo";
import { Icon } from "@/components/ui/Icon";
import { ChatCircle, PaperPlaneTilt } from "@/components/ui/icons";
import type { ContactDesign } from "./designs";
import styles from "./Overlays.module.css";

/** Card tiles and link buttons, in the order people reach for them. */
const ORDER: readonly SocialId[] = ["email", "phone", "linkedin", "github"];
const LINKS = ORDER.map((id) => socialLinks.find((link) => link.id === id)!);

const external = (link: (typeof LINKS)[number]) =>
  link.external ? { target: "_blank", rel: "noopener noreferrer" } : {};

/** A link's short name: "Call" for the phone, the site's name for the rest. */
const linkLabel = (dict: Dictionary, id: SocialId) => (id === "phone" ? dict.quickContact.call : dict.social[id]);

/** The message form in a pop-up, so visitors can write without scrolling to the end. */
export function QuickContact({ dict, design = "current" }: { dict: Dictionary; design?: ContactDesign }) {
  const t = dict.quickContact;
  const formId = useId();

  switch (design) {
    // iOS's contact card: photo, name, a row of action tiles, then the form.
    case "card":
      return (
        <div className={styles.card}>
          <header className={styles.cardHead}>
            {/* eslint-disable-next-line @next/next/no-img-element -- a static export: no image optimiser */}
            <img className={styles.avatar} src={profile.facePath} alt="" />
            <h2 className={styles.title}>{dict.person.name}</h2>
            <p className={styles.cardRole}>
              {dict.person.role} · {dict.person.location}
            </p>
          </header>
          <ul className={styles.tiles} aria-label={dict.social.listLabel}>
            {LINKS.map((link) => (
              <li key={link.id}>
                <a className={styles.tile} href={link.href} {...external(link)}>
                  <span className={styles.tileLogo}>
                    <LinkLogo id={link.id} />
                  </span>
                  {linkLabel(dict, link.id)}
                </a>
              </li>
            ))}
          </ul>
          <h3 className={styles.formLabel}>{t.title}</h3>
          <ContactForm dict={dict} variant="panel" />
        </div>
      );

    // Like the contact section: the form, then a gray button per link.
    case "links":
      return (
        <div className={styles.links}>
          <header>
            <h2 className={styles.title}>{t.title}</h2>
            <p className={styles.linksSub}>
              {dict.person.name} · {dict.person.role}
            </p>
          </header>
          <ContactForm dict={dict} variant="panel" />
          <ul className={styles.linkGrid} aria-label={dict.social.listLabel}>
            {LINKS.map((link) => (
              <li key={link.id}>
                <a className="btn btn-ghost" href={link.href} {...external(link)}>
                  <LinkLogo id={link.id} />
                  {linkLabel(dict, link.id)}
                </a>
              </li>
            ))}
          </ul>
        </div>
      );

    // iOS Mail's new message: Close | title | Send, a To: row, then the fields as lines.
    case "compose":
      return (
        <div className={styles.compose}>
          <header className={styles.composeBar}>
            <h2>{t.title}</h2>
            <button
              className={styles.sendRound}
              type="submit"
              form={formId}
              aria-label={dict.contact.send}
              data-tooltip=""
              data-tooltip-side="below"
            >
              <PaperPlaneTilt size={17} />
            </button>
          </header>
          <div className={styles.composeTo}>
            <span>To:</span>
            <span className={styles.chip}>
              {/* eslint-disable-next-line @next/next/no-img-element -- a static export: no image optimiser */}
              <img src={profile.facePath} alt="" />
              {dict.person.name}
            </span>
          </div>
          <ContactForm dict={dict} variant="compose" formId={formId} />
        </div>
      );

    default:
      return (
        <div className={styles.quick}>
          <header className={styles.quickHead}>
            <span className={styles.quickIcon} aria-hidden="true">
              <ChatCircle size={28} />
            </span>
            <h2 className={styles.title}>{t.title}</h2>
          </header>

          <ContactForm dict={dict} variant="panel" />

          <div className={styles.direct}>
            <a className="btn btn-ghost" href={`mailto:${profile.email}`}>
              <Icon name="mail" inline />
              {dict.social.email}
            </a>
            <a className="btn btn-ghost" href={profile.phoneHref}>
              <Icon name="phone" inline />
              {t.call}
            </a>
          </div>
        </div>
      );
  }
}
