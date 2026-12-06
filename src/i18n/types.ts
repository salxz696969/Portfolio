import type { ExperienceId } from "@/content/experience";
import type { SocialId } from "@/content/profile";
import type { ProjectId } from "@/content/projects";
import type { StackGroupId } from "@/content/stack";
import type { Accent, Bubble, IconStyle, LayoutChoice, LayoutOption, LightStyle } from "@/lib/theme";

export interface ProjectCopy {
  name: string;
  /** What it is, e.g. "Web app". */
  kind: string;
  role: string;
  summary: string;
  /** One caption per screenshot, in the order of the project's `images`: the feature it shows, as a short title. */
  shots: string[];
}

export interface ExperienceCopy {
  org: string;
  /** What sort of stop it is (education, programme, internship), beside the dates. */
  kind: string;
  /** My role there, one pill each. */
  roles: string[];
  period: string;
  summary: string;
}

/** Every piece of translated text on the site. Plain data only, so it can be passed to client components. */
/** One tile of the About bento: a small label, the main line and a muted line. */
export interface AboutTile {
  label: string;
  value: string;
  detail: string;
}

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
    /** Names the EN | ខ្មែរ switch for screen readers. */
    language: string;
    /** The header link to the terminal version of the portfolio. */
    tui: string;
    /** Its tooltip, and its name where only the icon shows. */
    tuiHint: string;
    /** The light/dark button's name and tooltip, by the theme it switches to. */
    toLight: string;
    toDark: string;
    /** The appearance picker: its button, its two groups and each choice's name. */
    appearance: {
      button: string;
      /** The group's heading, and its dark-mode choice. */
      lightStyle: string;
      dark: string;
      accent: string;
      styles: Record<LightStyle, string>;
      accents: Record<Accent, string>;
      bubble: string;
      bubbles: Record<Bubble, string>;
      icons: string;
      iconStyles: Record<IconStyle, string>;
      /** Headings and names for the layout choices (lib/theme.ts LAYOUT_CHOICES). */
      layouts: { [C in LayoutChoice]: { heading: string; options: Record<LayoutOption<C>, string> } };
    };
  };
  social: Record<SocialId, string> & { listLabel: string };
  hero: {
    titleBefore: string;
    titleAfter: string;
    /** Opens the quick message panel. */
    contact: string;
    scroll: string;
    /** The robot's loading screen in the hero; the page can't scroll until it's done. */
    loading: {
      title: string;
      engine: string;
      models: string;
      landing: string;
      ok: string;
      /** Under the first screen while scrolling is locked. */
      hint: string;
    };
  };
  /** Shared labels of the pop-up panels (CV, quick message). */
  overlay: {
    close: string;
  };
  cv: {
    title: string;
    download: string;
    loading: string;
    open: string;
    zoomIn: string;
    zoomOut: string;
    previewFailed: string;
  };
  quickContact: {
    title: string;
    /** The button that rings the phone number (the email one uses social.email). */
    call: string;
  };
  about: {
    title: string;
    /** A short description, one paragraph: the bento's wide tile. */
    intro: string;
    /** The bento's other tiles. */
    now: AboutTile;
    education: AboutTile;
    location: AboutTile;
    languages: {
      label: string;
      /** `bars` (1–3) is the level drawn as a meter; `level` says it for screen readers. */
      items: { name: string; level: string; bars: 1 | 2 | 3 }[];
    };
  };
  stack: {
    title: string;
    groups: Record<StackGroupId, string>;
  };
  projects: {
    title: string;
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
    current: string;
    /** The sat-nav banner's heading over each stop on the map. */
    arriving: string;
    /** "Stop {n} of {total}", counting the experience stops. */
    stopOf: string;
    /** The road signs on the map: home's province and the city. */
    places: { home: string; city: string };
    entries: Record<ExperienceId, ExperienceCopy>;
  };
  contact: {
    title: string;
    nameLabel: string;
    emailLabel: string;
    messageLabel: string;
    /** Hints inside the empty fields of the section's form. */
    namePlaceholder: string;
    emailPlaceholder: string;
    messagePlaceholder: string;
    send: string;
    sending: string;
    sent: string;
    /** Shown when sending fails; followed by a link to email directly. */
    failed: string;
    invalid: string;
    /** `{name}` is replaced with the sender's name. */
    subject: string;
  };
  /** The 404 page. */
  notFound: { title: string; back: string };
  robot: {
    greeting: string;
    tour: string;
    about: string;
    stack: string;
    projects: string;
    experience: string;
    contact: string;
  };
}
