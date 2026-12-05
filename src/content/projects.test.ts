import { describe, expect, it } from "vitest";
import { en } from "@/i18n/dictionaries/en";
import { km } from "@/i18n/dictionaries/km";
import { projects } from "./projects";

describe("project screenshots", () => {
  it.each([
    ["en", en],
    ["km", km],
  ] as const)("have one caption each in %s", (_, dict) => {
    for (const project of projects) {
      expect(dict.projects.entries[project.id].shots, project.id).toHaveLength(project.images.length);
    }
  });
});
