// Experience stops, oldest first: the robot's car drives past them in this
// order. Wording (organisation, role, dates, bullet points) is translated in
// the dictionaries.

export type ExperienceId = "cadt" | "ngep2" | "nextmake" | "ngep3" | "camcyber";

export interface ExperienceStop {
  id: ExperienceId;
  /** Still ongoing: shows a "now" badge. */
  current: boolean;
  tags: string[];
  link?: string;
}

export const experience: ExperienceStop[] = [
  { id: "cadt", current: true, tags: ["CADT", "Software Engineering"] },
  {
    id: "ngep2",
    current: false,
    tags: ["JavaScript", "Teaching"],
    link: "https://github.com/KOMPLEX-KH",
  },
  { id: "nextmake", current: false, tags: ["Full-Stack"] },
  { id: "ngep3", current: false, tags: ["Mentoring"] },
  { id: "camcyber", current: true, tags: ["AI", "MCP"] },
];
