import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { loadCarModel } from "./Car";
import { loadRobotModel } from "./ModelRobot";
import { loadTownModels } from "./townModels";

/** The experience map's Kenney models (scripts/town-assets/pack.mjs). */
const TOWN_MODEL_URL = "/town/town.glb";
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
  /** Matches the scene's fog and lighting to the page's light or dark mode. */
  setTheme(theme: "light" | "dark"): void;
  /** Switches how the tech-stack panels slide. */
  setDeckDesign(design: DeckDesign): void;
  destroy(): void;
}

type Loader = (url: string, onProgress?: (event: ProgressEvent) => void) => Promise<GLTF>;

/** Loads a model, or resolves undefined (with a warning) if it can't be loaded. */
async function tryLoad(
  url: string | undefined,
  load: Loader,
  what: string,
  onProgress?: (event: ProgressEvent) => void,
): Promise<GLTF | undefined> {
  if (!url) return undefined;
  try {
    return await load(url, onProgress);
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
  options: Omit<TourOptions, "robotModel" | "carModel" | "townModel"> & {
    modelUrl?: string;
    carModelUrl?: string;
    /** Colours the scene is built with; the default palette without it. */
    palette?: Palette;
    /** Share of the models downloaded, 0 to 1, as they arrive; null while a size is unknown. */
    onModelProgress?: (share: number | null) => void;
  },
): Promise<TourHandle> {
  const { modelUrl, carModelUrl, palette, onModelProgress, ...rest } = options;
  const urls = [modelUrl, carModelUrl, TOWN_MODEL_URL].filter(Boolean);
  const bytes = new Map<string, { loaded: number; total: number }>();
  const track = (url: string | undefined) => (event: ProgressEvent) => {
    if (!url || !onModelProgress) return;
    bytes.set(url, { loaded: event.loaded, total: event.lengthComputable ? event.total : 0 });
    const sizes = [...bytes.values()];
    const known = sizes.length === urls.length && sizes.every((size) => size.total > 0);
    const sum = (pick: (size: { loaded: number; total: number }) => number) =>
      sizes.reduce((total, size) => total + pick(size), 0);
    onModelProgress(known ? Math.min(1, sum((s) => s.loaded) / sum((s) => s.total)) : null);
  };
  const [robotModel, carModel, townModel] = await Promise.all([
    tryLoad(modelUrl, loadRobotModel, "Robot", track(modelUrl)),
    tryLoad(carModelUrl, loadCarModel, "Car", track(carModelUrl)),
    tryLoad(TOWN_MODEL_URL, loadTownModels, "Town", track(TOWN_MODEL_URL)),
    preloadStackLogos(rest.copy.stack.flatMap((group) => group.items)),
  ]);
  setScenePalette(palette ?? paletteById(DEFAULT_PALETTE));
  return new Tour({ ...rest, robotModel, carModel, townModel });
}
