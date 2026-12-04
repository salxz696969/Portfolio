// Projects, newest first: the showcase slides through them in this order.
// Wording (name, kind, role, summary, features) is translated in the
// dictionaries. These are placeholders until the real projects are in.

export type ProjectId = "project1" | "project2" | "project3" | "project4";

export interface Project {
  id: ProjectId;
  year: string;
  tags: string[];
  /** What the screenshot shows: a browser window or phones. Drawn as a placeholder without `image`. */
  screen: "web" | "phone";
  /** Screenshot in `public/`, 16:10. */
  image?: string;
  live?: string;
  code?: string;
}

export const projects: Project[] = [
  { id: "project1", year: "2026", tags: ["Angular", "NestJS", "PostgreSQL"], screen: "web" },
  { id: "project2", year: "2026", tags: ["Flutter", "Firebase"], screen: "phone" },
  { id: "project3", year: "2025", tags: ["Next.js", "TypeScript", "Docker"], screen: "web" },
  { id: "project4", year: "2025", tags: ["Python", "FastAPI", "Redis"], screen: "web" },
];
