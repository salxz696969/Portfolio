// Projects, in the order they run down the line. Wording (name, kind, role,
// summary, features) is translated in the dictionaries.
// Screenshots (public/projects/, 1600×1000) are composed from real screens of
// each app: the cover first, then the gallery slides in public/projects/<id>/.

export type ProjectId =
  | "duke"
  | "nakatani"
  | "slop"
  | "tui"
  | "komplex"
  | "food"
  | "epl"
  | "daklouk"
  | "applyjob"
  | "anki";

/**
 * Each tag's logo: a key for `components/ui/Icon` (a simple-icons slug or a
 * custom logo from `lib/icons.ts`, or a Phosphor stand-in where the tool has
 * no published logo).
 */
export const TAG_ICONS = {
  Angular: "angular",
  FastAPI: "fastapi",
  MCP: "modelcontextprotocol",
  gRPC: "grpc",
  LLMs: "llm",
  "React Admin": "react",
  MUI: "mui",
  NestJS: "nestjs",
  Prisma: "prisma",
  MySQL: "mysql",
  React: "react",
  Ink: "terminal",
  TypeScript: "typescript",
  ttyd: "terminal",
  Docker: "docker",
  "Next.js": "nextdotjs",
  "Three.js": "threedotjs",
  MeiliSearch: "meilisearch",
  XGBoost: "xgboost",
  MapLibre: "maplibre",
  Python: "python",
  pandas: "pandas",
  "scikit-learn": "scikitlearn",
  Gradio: "gradio",
  Flutter: "flutter",
  Dart: "dart",
  SQLite: "sqlite",
  uv: "uv",
  "UI Automation": "automation",
  JSON: "json",
  MongoDB: "mongodb",
  Redis: "redis",
  "Firebase Auth": "firebase",
  Rust: "rust",
  egui: "egui",
  Tokio: "tokio",
  JavaScript: "javascript",
  Tailscale: "tailscale",
} as const;

export type Tag = keyof typeof TAG_ICONS;

export interface Project {
  id: ProjectId;
  /** Its folder in the line's `cd` label: short, so the label fits beside the line. */
  folder: string;
  year: string;
  tags: Tag[];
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
    folder: "duke-ai",
    year: "2026",
    tags: ["Angular", "FastAPI", "MCP", "gRPC", "LLMs"],
    images: shots("duke", 6),
  },
  {
    id: "nakatani",
    folder: "nakatani",
    year: "2026",
    tags: ["React Admin", "MUI", "NestJS", "Prisma", "MySQL"],
    // Only the cover: it is a client's app.
    images: shots("nakatani", 0),
  },
  {
    id: "slop",
    folder: "slop-factory",
    year: "2026",
    tags: ["Rust", "egui", "Tokio", "JavaScript", "Tailscale"],
    images: shots("slop", 5),
    code: "https://github.com/salxz696969/slop-factory",
  },
  {
    id: "tui",
    folder: "portfolio-tui",
    year: "2026",
    tags: ["React", "Ink", "TypeScript", "ttyd", "Docker"],
    images: shots("tui", 4),
    live: "https://sao-visal-portfolio-tui.onrender.com",
    code: "https://github.com/salxz696969/Portfolio-TUI",
  },
  {
    id: "komplex",
    folder: "komplex",
    year: "2025",
    tags: ["Next.js", "TypeScript", "Three.js", "MeiliSearch"],
    images: shots("komplex", 7),
    code: "https://github.com/KOMPLEX-KH/KOMPLEX",
  },
  {
    id: "food",
    folder: "food-eta",
    year: "2026",
    tags: ["Next.js", "FastAPI", "XGBoost", "MapLibre"],
    images: shots("food", 6),
    code: "https://github.com/Neitong-Keo/Smart-food-delivery-Time-Prediction",
  },
  {
    id: "epl",
    folder: "epl-predictor",
    year: "2026",
    tags: ["Python", "pandas", "scikit-learn", "XGBoost", "Gradio"],
    images: shots("epl", 3),
    code: "https://github.com/salxz696969/premier-league-prediction-2019-2020",
  },
  {
    id: "daklouk",
    folder: "dak-louk",
    year: "2026",
    tags: ["Flutter", "Dart", "SQLite"],
    images: shots("daklouk", 2),
    code: "https://github.com/salxz696969/dak_louk",
  },
  {
    id: "applyjob",
    folder: "apply-job",
    year: "2026",
    tags: ["Python", "uv", "UI Automation", "JSON"],
    images: shots("applyjob", 4),
    code: "https://github.com/salxz696969/applying-job-cli",
  },
  {
    id: "anki",
    folder: "anki-clone",
    year: "2025",
    tags: ["Next.js", "TypeScript", "MongoDB", "Redis", "Firebase Auth"],
    images: shots("anki", 3),
    // The deployed site is offline, so no live link.
    code: "https://github.com/salxz696969/anki-clone",
  },
];
