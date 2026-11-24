import { Tour, type TourCopy, type TourOptions } from "./Tour";

export type { RobotLines, TourCopy, TourOptions } from "./Tour";
export type { RingGroup } from "./Ring";

export interface TourHandle {
  /** Switches the robot's lines and the ring's labels, e.g. after a language change. */
  setCopy(copy: TourCopy): void;
  destroy(): void;
}

/** Starts the robot tour. Throws if WebGL or a required page element is missing. */
export function createTour(options: TourOptions): TourHandle {
  return new Tour(options);
}
