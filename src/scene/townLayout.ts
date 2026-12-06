/**
 * The experience map: one road through a small town, mostly straight from
 * west to east with a few rounded jogs, from home past each experience stop.
 * Pure data, no three.js.
 *
 * Ground-plane coordinates as in `roadPath.ts`: -z is north (heading 0), +x is
 * east (heading π/2). The camera looks at the map from the south, so the
 * landmarks stand on the north side of the road, behind it, never in front of
 * the car.
 */

/** What stands at a stop. The order of `MAP_STOPS` follows the experience stops. */
export type LandmarkKind = "home" | "school" | "tutor" | "office" | "mentor" | "party";

export interface MapStop {
  kind: LandmarkKind;
  /** On the route, at the middle of the landmark's front. */
  x: number;
  z: number;
  /** Which side of the road the landmark stands on: 1 right, -1 left (as the car drives). */
  side: 1 | -1;
}

/** Width of the road, kerb to kerb. */
export const STREET = 8;
/** Width of the pavement on either side. */
export const PAVEMENT = 1.8;
/** Radius the road's corners are rounded with. */
export const CORNER_RADIUS = 9;

/** The road, corner by corner: east, with a jog to the north and back between stops. */
export const ROUTE: readonly { x: number; z: number }[] = [
  { x: -150, z: 0 },
  { x: 90, z: 0 },
  { x: 90, z: -30 },
  { x: 210, z: -30 },
  { x: 210, z: 0 },
  { x: 300, z: 0 },
  { x: 300, z: -30 },
  { x: 700, z: -30 },
];

/** Road distance of the first route point: home, at (0, 0), is distance 0. */
export const ROUTE_START = -150;

/** Home first (no card), then one stop per experience, oldest first; all on the north side. */
export const MAP_STOPS: readonly MapStop[] = [
  { kind: "home", x: 0, z: 0, side: -1 },
  { kind: "school", x: 55, z: 0, side: -1 },
  { kind: "tutor", x: 125, z: -30, side: -1 },
  { kind: "office", x: 180, z: -30, side: -1 },
  { kind: "mentor", x: 250, z: 0, side: -1 },
  { kind: "party", x: 345, z: -30, side: -1 },
];

/** Small deterministic random numbers, so the town is the same on every visit. */
export function seeded(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
