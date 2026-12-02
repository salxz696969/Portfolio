import type { ExperienceId } from "@/content/experience";
import type { SocialId } from "@/content/profile";
import type { StackGroupId } from "@/content/stack";

export interface ExperienceCopy {
  org: string;
  role: string;
  period: string;
  points: string[];
  linkLabel?: string;
}

/** Every piece of translated text on the site. Plain data only, so it can be passed to client components. */
export interface Dictionary {
  meta: {
    title: string;
    description: string;
  };
  person: {
    name: string;
    role: string;
    location: string;
  };
  nav: {
    skip: string;
    sections: string;
    about: string;
    stack: string;
    experience: string;
    contact: string;
    cta: string;
    /** Name of the other language, written in that language. */
    switchLabel: string;
    switchAria: string;
  };
  social: Record<SocialId, string> & { listLabel: string };
  hero: {
    kicker: string;
    titleBefore: string;
    titleAfter: string;
    lead: string;
    contact: string;
    cv: string;
    scroll: string;
  };
  about: {
    title: string;
    paragraphs: string[];
    facts: { label: string; value: string }[];
    softSkillsLabel: string;
    softSkills: string[];
  };
  stack: {
    title: string;
    hint: string;
    groups: Record<StackGroupId, string>;
  };
  experience: {
    title: string;
    hint: string;
    current: string;
    entries: Record<ExperienceId, ExperienceCopy>;
  };
  contact: {
    title: string;
    heading: string;
    text: string;
    nameLabel: string;
    emailLabel: string;
    messageLabel: string;
    send: string;
    sending: string;
    sent: string;
    /** Shown when sending fails; followed by a link to email directly. */
    failed: string;
    invalid: string;
    /** `{name}` is replaced with the sender's name. */
    subject: string;
    locationLabel: string;
  };
  robot: {
    greeting: string;
    tour: string;
    about: string;
    stack: string;
    experience: string;
    contact: string;
  };
  footer: {
    built: string;
    terminal: string;
  };
}
