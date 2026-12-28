import { describe, expect, it } from "vitest";
import { en } from "@/i18n/dictionaries/en";
import { ja } from "@/i18n/dictionaries/ja";
import { km } from "@/i18n/dictionaries/km";
import { getIcon } from "@/lib/icons";
import { TAG_ICONS, projects } from "./projects";

describe("project screenshots", () => {
  it.each([
    ["en", en],
    ["km", km],
    ["ja", ja],
  ] as const)("have one caption each in %s", (_, dict) => {
    for (const project of projects) {
      expect(dict.projects.entries[project.id].shots, project.id).toHaveLength(
        project.images.length,
      );
    }
  });
});

describe("project tags", () => {
  // Phosphor stand-ins (components/ui/Icon.tsx); every other key is a logo.
  const symbols = new Set(["llm", "terminal", "grpc", "xgboost", "automation", "egui"]);
  it("all have a logo", () => {
    for (const key of Object.values(TAG_ICONS)) {
      if (!symbols.has(key)) expect(() => getIcon(key), key).not.toThrow();
    }
  });
});
