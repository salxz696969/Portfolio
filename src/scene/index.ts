import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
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

/**
 * Starts the robot tour. Loads the robot model first when `modelUrl` is given;
 * if it can't be loaded the built-in robot is used. Rejects if WebGL or a
 * required page element is missing.
 */
export async function createTour(
  options: Omit<TourOptions, "robotModel"> & { modelUrl?: string },
): Promise<TourHandle> {
  const { modelUrl, ...rest } = options;
  let robotModel: GLTF | undefined;
  if (modelUrl) {
    try {
      robotModel = await loadRobotModel(modelUrl);
    } catch (error) {
      console.warn("Robot model could not be loaded; using the built-in robot.", error);
    }
  }
  return new Tour({ ...rest, robotModel });
}
