// Projects, in the order they run down the line. Wording (name, kind, role,
// summary, features) is translated in the dictionaries.
// Screenshots (public/projects/, 1600×1000) are composed from real screens of
// each app: the cover first, then the gallery slides in public/projects/<id>/.

export type ProjectId =
  | "duke"
  | "nakatani"
  | "tui"
  | "komplex"
  | "food"
  | "epl"
  | "daklouk"
  | "applyjob"
  | "anki";

export interface Project {
  id: ProjectId;
  year: string;
  tags: string[];
  /** Screenshots in `public/`, 16:10, the cover first. */
  images: string[];
  live?: string;
  code?: string;
}

/** The cover and `count` gallery slides of a project. */
const shots = (id: ProjectId, count: number) => [
  `/projects/${id}.webp`,
  ...Array.from({ length: count }, (_, i) => `/projects/${id}/${i + 1}.webp`),
];

export const projects: Project[] = [
  {
    id: "duke",
    year: "2026",
    tags: ["Angular", "FastAPI", "MCP", "gRPC", "LLMs"],
    images: shots("duke", 6),
  },
  {
    id: "nakatani",
    year: "2026",
    tags: ["React Admin", "MUI", "NestJS", "Prisma", "MySQL"],
    // Only the cover: it is a client's app.
    images: shots("nakatani", 0),
  },
  {
    id: "tui",
    year: "2026",
    tags: ["React", "Ink", "TypeScript", "ttyd", "Docker"],
    images: shots("tui", 4),
    live: "https://sao-visal-portfolio-tui.onrender.com",
    code: "https://github.com/salxz696969/Portfolio-TUI",
  },
  {
    id: "komplex",
    year: "2025",
    tags: ["Next.js", "TypeScript", "Three.js", "MeiliSearch"],
    images: shots("komplex", 7),
    code: "https://github.com/KOMPLEX-KH/KOMPLEX",
  },
  {
    id: "food",
    year: "2026",
    tags: ["Next.js", "FastAPI", "XGBoost", "MapLibre"],
    images: shots("food", 6),
    code: "https://github.com/Neitong-Keo/Smart-food-delivery-Time-Prediction",
  },
  {
    id: "epl",
    year: "2026",
    tags: ["Python", "pandas", "scikit-learn", "XGBoost", "Gradio"],
    images: shots("epl", 3),
    code: "https://github.com/salxz696969/premier-league-prediction-2019-2020",
  },
  {
    id: "daklouk",
    year: "2026",
    tags: ["Flutter", "Dart", "SQLite"],
    images: shots("daklouk", 2),
    code: "https://github.com/salxz696969/dak_louk",
  },
  {
    id: "applyjob",
    year: "2026",
    tags: ["Python", "uv", "UI Automation", "JSON"],
    // Only the cover, drawn with made-up applicant and company details.
    images: shots("applyjob", 0),
    code: "https://github.com/salxz696969/applying-job-cli",
  },
  {
    id: "anki",
    year: "2025",
    tags: ["Next.js", "TypeScript", "MongoDB", "Redis", "Firebase Auth"],
    images: shots("anki", 4),
    // The deployed site is offline, so no live link.
    code: "https://github.com/salxz696969/anki-clone",
  },
];
