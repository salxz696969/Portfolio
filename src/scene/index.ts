import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { loadCarModel } from "./Car";
import { loadRobotModel } from "./ModelRobot";
import { Tour, type TourCopy, type TourOptions } from "./Tour";

export type { RobotLines, TourCopy, TourOptions } from "./Tour";
export type { RingGroup } from "./Ring";
export type { FaceStyle } from "./FaceScreen";

export interface TourHandle {
  /** Switches the robot's lines and the ring's labels, e.g. after a language change. */
  setCopy(copy: TourCopy): void;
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
  },
): Promise<TourHandle> {
  const { modelUrl, carModelUrl, ...rest } = options;
  const [robotModel, carModel] = await Promise.all([
    tryLoad(modelUrl, loadRobotModel, "Robot"),
    tryLoad(carModelUrl, loadCarModel, "Car"),
  ]);
  return new Tour({ ...rest, robotModel, carModel });
}
