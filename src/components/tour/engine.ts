/**
 * The 3D scene's code as its own chunk (three.js, GSAP, Lenis). `Tour` imports
 * it after hydration; the default export is an empty component that `Tour` also
 * renders through next/dynamic, only so that the page's HTML preloads the chunk.
 * Without that the browser found it once all the other scripts had run.
 */
export { createTour } from "@/scene";

export default function Engine() {
  return null;
}