import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { loadCarModel } from "./Car";
import { loadRobotModel } from "./ModelRobot";
import { DEFAULT_PALETTE, paletteById, setScenePalette, type Palette } from "./palette";
import type { DeckDesign } from "./deckLayouts";
import { preloadStackLogos } from "./holoDraw";
import { Tour, type TourCopy, type TourOptions } from "./Tour";

export type { RobotLines, TourCopy, TourOptions } from "./Tour";
export type { DeckGroup } from "./HoloDeck";
export type { FaceStyle } from "./FaceScreen";
export type { DeckDesign } from "./deckLayouts";

export interface TourHandle {
  /** Switches the robot's lines and the panels' labels, e.g. after a language change. */
  setCopy(copy: TourCopy): void;
  /** Switches how the tech-stack panels slide. */
  setDeckDesign(design: DeckDesign): void;
  destroy(): void;
}

/** Loads a model, or resolves undefined (with a warning) if it can't be loaded. */
async function tryLoad(
  url: string | undefined,
  load: (url: string) => Promise<GLTF>,
  what: string,
): Promise<GLTF | undefined> {
  if (!url) return undefined;
  try {
    return await load(url);
  } catch (error) {
    console.warn(`${what} model could not be loaded; using the built-in one.`, error);
    return undefined;
  }
}

/**
 * Starts the robot tour. Loads the robot and car models first when their URLs
 * are given; a model that can't be loaded is replaced by the built-in one.
 * Rejects if WebGL or a required page element is missing.
 */
export async function createTour(
  options: Omit<TourOptions, "robotModel" | "carModel"> & {
    modelUrl?: string;
    carModelUrl?: string;
    /** Colours the scene is built with; the default palette without it. */
    palette?: Palette;
  },
): Promise<TourHandle> {
  const { modelUrl, carModelUrl, palette, ...rest } = options;
  const [robotModel, carModel] = await Promise.all([
    tryLoad(modelUrl, loadRobotModel, "Robot"),
    tryLoad(carModelUrl, loadCarModel, "Car"),
    preloadStackLogos(rest.copy.stack.flatMap((group) => group.items)),
  ]);
  setScenePalette(palette ?? paletteById(DEFAULT_PALETTE));
  return new Tour({ ...rest, robotModel, carModel });
}
