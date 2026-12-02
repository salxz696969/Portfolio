import type { Group, Mesh, Vector3 } from "three";
import type { FaceScreen } from "./FaceScreen";

/** Height of the robot from thruster flame tip to the top of its head, at scale 1. */
export const ROBOT_HEIGHT = 2.45;
/** Vertical offset from the root origin to the robot's visual centre, at scale 1. */
export const ROBOT_CENTER_Y = 0.2;

/**
 * What the tour needs from a robot. The director sets the root transform and
 * a few high-level controls; the robot animates itself from them.
 */
export interface TourRobot {
  readonly root: Group;
  readonly screen: FaceScreen;
  readonly faceMesh: Mesh;
  /** 0 = shut down (lights off, head drooped) … 1 = running. */
  power: number;
  /** Thruster strength, 0..1. */
  thrust: number;
  /** Pose weights, 0..1. */
  wave: number;
  present: number;
  seated: number;
  /** Head turn in radians; π looks backwards (used while driving). */
  headYaw: number;
  /** Steering while seated, -1 (full left) … 1 (full right): the hands turn the wheel. */
  steer: number;
  /** Working a touch screen in front of it, 0..1: the right hand hovers over the screen. */
  console: number;
  /** The finger pressing the touch screen, 0..1 (on top of `console`). */
  tap: number;
  /** Head tilt in radians; positive looks down (at the touch screen). */
  headPitch: number;
  update(dt: number, time: number): void;
  /** World position just above the head, for the speech bubble. */
  headTop(out: Vector3): Vector3;
  dispose(): void;
}
