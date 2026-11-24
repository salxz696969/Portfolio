// The tech stack shown on the spinning ring. Group titles are translated in
// the dictionaries; technology names are not.

export type StackGroupId = "languages" | "frontend" | "backend" | "databases" | "ai" | "tools";

export interface StackItem {
  name: string;
  /** Key in `lib/icons.ts`. */
  icon: string;
}

export interface StackGroup {
  id: StackGroupId;
  items: StackItem[];
}

export const stack: StackGroup[] = [
  {
    id: "languages",
    items: [
      { name: "JavaScript", icon: "javascript" },
      { name: "TypeScript", icon: "typescript" },
      { name: "Python", icon: "python" },
      { name: "Dart", icon: "dart" },
    ],
  },
  {
    id: "frontend",
    items: [
      { name: "React", icon: "react" },
      { name: "Next.js", icon: "nextdotjs" },
      { name: "Angular", icon: "angular" },
      { name: "Flutter", icon: "flutter" },
      { name: "Tailwind", icon: "tailwindcss" },
      { name: "Svelte", icon: "svelte" },
    ],
  },
  {
    id: "backend",
    items: [
      { name: "NestJS", icon: "nestjs" },
      { name: "Express", icon: "express" },
      { name: "FastAPI", icon: "fastapi" },
      { name: "GraphQL", icon: "graphql" },
      { name: "Node.js", icon: "nodedotjs" },
    ],
  },
  {
    id: "databases",
    items: [
      { name: "PostgreSQL", icon: "postgresql" },
      { name: "MySQL", icon: "mysql" },
      { name: "MongoDB", icon: "mongodb" },
      { name: "Redis", icon: "redis" },
      { name: "SQLite", icon: "sqlite" },
    ],
  },
  {
    id: "ai",
    items: [
      { name: "Claude Code", icon: "claude" },
      { name: "Codex", icon: "codex" },
      { name: "OpenCode", icon: "opencode" },
      { name: "MCP", icon: "modelcontextprotocol" },
      { name: "Gemini API", icon: "googlegemini" },
    ],
  },
  {
    id: "tools",
    items: [
      { name: "Git", icon: "git" },
      { name: "Docker", icon: "docker" },
      { name: "Cloudflare R2", icon: "cloudflare" },
      { name: "GitHub", icon: "github" },
    ],
  },
];
