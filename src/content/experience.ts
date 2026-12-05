// Experience stops, oldest first: the robot's car drives past them in this
// order. Wording (organisation, kind, roles, dates, summary) is translated in
// the dictionaries.

export type ExperienceId = "cadt" | "ngep2" | "nextmake" | "ngep3" | "camcyber";

export interface ExperienceStop {
  id: ExperienceId;
  /** Still ongoing: shows a "now" tag on the photo. */
  current: boolean;
  /** Photos in `public/experience/<id>/`, 16:9 (960×540), shown in turn on the card. */
  images: string[];
  link?: string;
}

/** The first `count` photos of a stop. */
const photos = (id: ExperienceId, count: number) =>
  Array.from({ length: count }, (_, i) => `/experience/${id}/${i + 1}.webp`);

export const experience: ExperienceStop[] = [
  { id: "cadt", current: true, images: photos("cadt", 1) },
  {
    id: "ngep2",
    current: false,
    images: photos("ngep2", 2),
    link: "https://github.com/KOMPLEX-KH",
  },
  { id: "nextmake", current: false, images: photos("nextmake", 2) },
  { id: "ngep3", current: false, images: photos("ngep3", 1) },
  { id: "camcyber", current: true, images: photos("camcyber", 2) },
];
