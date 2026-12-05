import type { ExperienceId } from "@/content/experience";
import type { SocialId } from "@/content/profile";
import type { ProjectId } from "@/content/projects";
import type { StackGroupId } from "@/content/stack";

export interface ProjectCopy {
  name: string;
  /** What it is, e.g. "Web app". */
  kind: string;
  role: string;
  summary: string;
  features: string[];
  /** One caption per screenshot, in the order of the project's `images`: the feature it shows. */
  shots: ShotCopy[];
}

export interface ShotCopy {
  title: string;
  text: string;
}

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
    projects: string;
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
  projects: {
    title: string;
    hint: string;
    live: string;
    code: string;
    /** Labels for a project's screenshot gallery. `{name}` is the project, `{n}` / `{total}` the screenshot. */
    gallery: {
      expand: string;
      close: string;
      previous: string;
      next: string;
      /** Accessible label of one screenshot. */
      shot: string;
    };
    entries: Record<ProjectId, ProjectCopy>;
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
    projects: string;
    experience: string;
    contact: string;
  };
  footer: {
    built: string;
    terminal: string;
  };
}
