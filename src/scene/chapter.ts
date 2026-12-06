/**
 * Which part of a pinned section the tour is showing, for the nav's path
 * (`~/sao-visal/stack/frontend`). The pinned sections scroll without their
 * parts ever crossing the screen, so only the scene knows: it fires this
 * on window whenever the part changes. No three.js here, so the nav can
 * import it without loading the scene.
 */
export const CHAPTER_EVENT = "tour:chapter";

export interface ChapterDetail {
  section: "stack" | "experience";
  /** The stack group in front, or the experience stop the car has reached (-1 before the first). */
  index: number;
}