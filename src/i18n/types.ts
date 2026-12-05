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
    /** The first screen (the hero), first on the section rail. */
    home: string;
    /** The header button that opens the CV viewer. */
    cv: string;
    /** The wordmark at the top left, between "~/" and "_". */
    brand: string;
    /** Names the EN | ខ្មែរ switch for screen readers. */
    language: string;
  };
  social: Record<SocialId, string> & { listLabel: string };
  hero: {
    titleBefore: string;
    titleAfter: string;
    /** Opens the quick message panel. */
    contact: string;
    scroll: string;
  };
  /** Shared labels of the pop-up panels (CV, quick message). */
  overlay: {
    close: string;
  };
  cv: {
    title: string;
    download: string;
    /** The download button once the file has been handed to the browser. */
    downloaded: string;
    open: string;
    /** Shown instead of the PDF where the browser can't show one inline (most phones). */
    unsupported: string;
  };
  quickContact: {
    title: string;
    /** The button that rings the phone number (the email one uses social.email). */
    call: string;
  };
  about: {
    title: string;
    /** A short description, one paragraph. */
    intro: string;
    /** Rows of the info list: what I'm doing now, education, location. */
    facts: { label: string; value: string; detail?: string }[];
    languagesLabel: string;
    languages: { name: string; level: string }[];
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
