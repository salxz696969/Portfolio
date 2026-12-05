// Facts that are the same in every language.

export const siteUrl = "https://saovisal.me";

export const profile = {
  email: "saovisal12192005@gmail.com",
  phoneDisplay: "+855 96 664 3834",
  phoneHref: "tel:+855966643834",
  github: "https://github.com/salxz696969",
  githubHandle: "salxz696969",
  linkedin: "https://www.linkedin.com/in/sao-visal-7145b7339/",
  linkedinHandle: "sao-visal",
  cvPath: "/Sao_Visal_CV.pdf",
  /**
   * Web3Forms access key: the contact form posts here and Web3Forms emails the
   * message to the address the key was made for. It is a public key, meant to
   * sit in front-end code. Get one at https://web3forms.com.
   */
  contactFormKey: "b72b695a-37d8-4838-b10b-e96a550f2ba3",
  tuiUrl: "https://portfolio-tui.saovisal.me",
  facePath: "/profile.jpg",
  /** Rigged robot model (not in git, see scripts/robot-model/README.md). */
  robotModelPath: process.env.NEXT_PUBLIC_ROBOT_MODEL_URL?.trim() || "/models/robot.glb",
  /** The car the robot drives: Kenney Car Kit's sports hatchback (CC0, in git). */
  carModelPath: "/car/hatchback-sports.glb",
  /** The robot's screen: "simple" (glowing eyes) or "photo" (facePath). */
  robotFace: "simple",
} as const;

export type SocialId = "github" | "linkedin" | "email" | "phone";

/** Profiles that open in the site's own preview panel before leaving the page. */
export type PreviewId = Extract<SocialId, "github" | "linkedin">;

export const isPreviewId = (id: SocialId): id is PreviewId => id === "github" || id === "linkedin";

export interface SocialLink {
  id: SocialId;
  icon: string;
  href: string;
  /** Short text shown next to the icon. */
  handle: string;
  external: boolean;
}

export const socialLinks: SocialLink[] = [
  {
    id: "github",
    icon: "github",
    href: profile.github,
    handle: profile.githubHandle,
    external: true,
  },
  {
    id: "linkedin",
    icon: "linkedin",
    href: profile.linkedin,
    handle: profile.linkedinHandle,
    external: true,
  },
  {
    id: "email",
    icon: "mail",
    href: `mailto:${profile.email}`,
    handle: profile.email,
    external: false,
  },
  {
    id: "phone",
    icon: "phone",
    href: profile.phoneHref,
    handle: profile.phoneDisplay,
    external: false,
  },
];
