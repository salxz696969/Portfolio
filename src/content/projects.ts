// Projects, in the order the showcase slides through them. Wording (name,
// kind, role, summary, features) is translated in the dictionaries.
// Covers (public/projects/, 1600×1000) are composed from real screenshots.

export type ProjectId = "duke" | "nakatani" | "tui" | "komplex" | "food" | "epl" | "daklouk" | "flashcard";

export interface Project {
  id: ProjectId;
  year: string;
  tags: string[];
  /** What the screenshot shows: a browser window or phones. Drawn as a placeholder without `image`. */
  screen: "web" | "phone";
  /** Cover in `public/`, 16:10. */
  image?: string;
  live?: string;
  code?: string;
}

export const projects: Project[] = [
  {
    id: "duke",
    year: "2026",
    tags: ["Angular", "FastAPI", "MCP", "gRPC", "LLMs"],
    screen: "web",
    image: "/projects/duke.webp",
  },
  {
    id: "nakatani",
    year: "2026",
    tags: ["React Admin", "MUI", "NestJS", "Prisma", "MySQL"],
    screen: "web",
    image: "/projects/nakatani.webp",
  },
  {
    id: "tui",
    year: "2026",
    tags: ["React", "Ink", "TypeScript", "ttyd", "Docker"],
    screen: "web",
    image: "/projects/tui.webp",
    live: "https://sao-visal-portfolio-tui.onrender.com",
    code: "https://github.com/salxz696969/Portfolio-TUI",
  },
  {
    id: "komplex",
    year: "2025",
    tags: ["Next.js", "TypeScript", "Three.js", "MeiliSearch"],
    screen: "web",
    image: "/projects/komplex.webp",
    code: "https://github.com/KOMPLEX-KH/KOMPLEX",
  },
  {
    id: "food",
    year: "2026",
    tags: ["Next.js", "FastAPI", "XGBoost", "MapLibre"],
    screen: "web",
    image: "/projects/food.webp",
    code: "https://github.com/Neitong-Keo/Smart-food-delivery-Time-Prediction",
  },
  {
    id: "epl",
    year: "2026",
    tags: ["Python", "pandas", "scikit-learn", "XGBoost", "Gradio"],
    screen: "web",
    image: "/projects/epl.webp",
    code: "https://github.com/salxz696969/premier-league-prediction-2019-2020",
  },
  {
    id: "daklouk",
    year: "2026",
    tags: ["Flutter", "Dart", "SQLite"],
    screen: "phone",
    image: "/projects/daklouk.webp",
    code: "https://github.com/salxz696969/dak_louk",
  },
  {
    id: "flashcard",
    year: "2025",
    tags: ["React", "Vite", "Bootstrap"],
    screen: "web",
    image: "/projects/flashcard.webp",
    live: "https://japanese-flash-card-five.vercel.app",
    code: "https://github.com/salxz696969/japanese_flashCard",
  },
];
