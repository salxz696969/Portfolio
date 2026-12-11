// Experience stops, oldest first: the robot's car drives past them in this
// order. Wording (organisation, kind, roles, dates, summary) is translated in
// the dictionaries.

export type ExperienceId = "cadt" | "ngep2" | "nextmake" | "ngep3" | "camcyber";

export interface ExperienceStop {
  id: ExperienceId;
  /** Photos in `public/experience/<id>/`, 16:9 (960×540), shown in turn on the card. */
  images: string[];
}

/** The first `count` photos of a stop. */
const photos = (id: ExperienceId, count: number) =>
  Array.from({ length: count }, (_, i) => `/experience/${id}/${i + 1}.webp`);

export const experience: ExperienceStop[] = [
  { id: "cadt", images: photos("cadt", 1) },
  { id: "ngep2", images: photos("ngep2", 2) },
  { id: "nextmake", images: photos("nextmake", 2) },
  { id: "ngep3", images: photos("ngep3", 1) },
  { id: "camcyber", images: photos("camcyber", 2) },
];
