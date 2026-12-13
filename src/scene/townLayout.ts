/**
 * The experience map: one road, mostly straight from west to east with a few
 * rounded jogs, from home in the Takeo countryside through the city and over
 * the river to the school outside it, then past each later stop in town. Pure
 * data, no three.js.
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
/** The robot drives two units to the right of the road centerline. */
export const DRIVE_LANE = 2;
/** Radius the road's corners are rounded with. */
export const CORNER_RADIUS = 9;

/** The road passes the house in Takeo at x = 0, with 70 units of countryside before Phnom Penh. */
export const CITY_START = 70;
export const CITY_END = CITY_START + 50;

/**
 * Leaving the city, the road crosses a river on a bridge, as the roads out
 * of Phnom Penh cross the Tonle Sap, the Mekong or the Bassac. The river runs
 * north to south across the whole map, its water `RIVER_DEPTH` below the bank.
 */
export const RIVER_WEST = CITY_END + 16;
export const RIVER_EAST = RIVER_WEST + 22;
export const RIVER_DEPTH = 2.4;

/** Whether something `margin` wide at east-west position `x` would stand in the river or on its walls. */
export function overRiver(x: number, margin = 0) {
  return x > RIVER_WEST - margin - 0.8 && x < RIVER_EAST + margin + 0.8;
}

/**
 * The bridge climbs ramps `BRIDGE_RAMP` long to `BRIDGE_RISE` above the bank
 * at the river's edges, and arches `BRIDGE_ARCH` higher over the middle.
 */
export const BRIDGE_RISE = 1.6;
export const BRIDGE_ARCH = 0.5;
export const BRIDGE_RAMP = 14;
export const BRIDGE_WEST = RIVER_WEST - BRIDGE_RAMP;
export const BRIDGE_EAST = RIVER_EAST + BRIDGE_RAMP;

const smooth = (t: number) => t * t * (3 - 2 * t);

/**
 * Height of the road's surface at east-west position `x`: 0 everywhere but
 * on the bridge. The route only ever passes that x on the bridge's straight
 * (it runs east and never doubles back), so x alone says where it is.
 */
export function roadHeight(x: number): number {
  if (x <= BRIDGE_WEST || x >= BRIDGE_EAST) return 0;
  if (x < RIVER_WEST) return BRIDGE_RISE * smooth((x - BRIDGE_WEST) / BRIDGE_RAMP);
  if (x > RIVER_EAST) return BRIDGE_RISE * smooth((BRIDGE_EAST - x) / BRIDGE_RAMP);
  const arch = Math.sin((Math.PI * (x - RIVER_WEST)) / (RIVER_EAST - RIVER_WEST));
  return BRIDGE_RISE + BRIDGE_ARCH * arch * arch;
}

/** The road's rise per unit east at `x` (its slope going east). */
export function roadGrade(x: number): number {
  return (roadHeight(x + 0.05) - roadHeight(x - 0.05)) / 0.1;
}

/** Where the road turns north after the bridge, towards the school. */
const JOG = RIVER_EAST + 26;

/** The road, corner by corner: east, with a jog to the north and back between stops. */
export const ROUTE: readonly { x: number; z: number }[] = [
  { x: -150, z: 0 },
  { x: JOG, z: 0 },
  { x: JOG, z: -30 },
  { x: JOG + 205, z: -30 },
  { x: JOG + 205, z: 0 },
  { x: JOG + 295, z: 0 },
  { x: JOG + 295, z: -30 },
  { x: JOG + 685, z: -30 },
];

/** Road distance of the first route point: home, at (0, 0), is distance 0. */
export const ROUTE_START = -150;

/** Home first (no card), then one stop per experience, oldest first; all on the north side. */
export const MAP_STOPS: readonly MapStop[] = [
  { kind: "home", x: 0, z: 0, side: -1 },
  { kind: "school", x: JOG + 50, z: -30, side: -1 },
  { kind: "tutor", x: JOG + 120, z: -30, side: -1 },
  { kind: "office", x: JOG + 175, z: -30, side: -1 },
  { kind: "mentor", x: JOG + 250, z: 0, side: -1 },
  { kind: "party", x: JOG + 345, z: -30, side: -1 },
];

/** The garage opening and the car's spot on the path, relative to the front pavement. */
export const HOME_GARAGE = { front: -7.5, opening: 4.4 } as const;
export const HOME_PARKED_Z = -4;

/**
 * What the roadside is like: rice fields and sugar palms round home in Takeo,
 * the city (Phnom Penh) packed with buildings, open outskirts round the
 * school, then a town for the later stops.
 */
export type Zone = "country" | "city" | "outskirts" | "town";

/** Where each zone starts, going east; the first one also covers everything west of it. */
export const ZONES: readonly { from: number; zone: Zone }[] = [
  { from: -Infinity, zone: "country" },
  { from: CITY_START, zone: "city" },
  { from: CITY_END, zone: "outskirts" },
  { from: JOG + 90, zone: "town" },
];

/** The zone at east-west position `x`. */
export function zoneAt(x: number): Zone {
  let zone: Zone = ZONES[0]!.zone;
  for (const z of ZONES) if (x >= z.from) zone = z.zone;
  return zone;
}

/** The Khmer and Latin names printed on the Cambodian roadside signs. */
export const ROAD_PLACES = {
  home: { khmer: "តាកែវ", latin: "TAKEO" },
  city: { khmer: "ភ្នំពេញ", latin: "PHNOM PENH" },
} as const;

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
