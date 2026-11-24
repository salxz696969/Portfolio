import { Tour, type TourOptions } from "./Tour";

export type { RobotLines, TourCopy, TourOptions } from "./Tour";
export type { RingGroup } from "./Ring";

export interface TourHandle {
  destroy(): void;
}

/** Starts the robot tour. Throws if WebGL or a required page element is missing. */
export function createTour(options: TourOptions): TourHandle {
  return new Tour(options);
}
