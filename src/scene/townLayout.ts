import { cornerRoad, nearestDistance, newRoadPoint, sampleRoad, type RoadPath } from "./roadPath";

/**
 * The experience map, after the real drive from home to CADT, shortened:
 * out of the house on a lane in Angk Ta Saom, past its market, right onto
 * National Road 3 through the Takeo rice fields, into Phnom Penh, a left and
 * a right to the Chroy Changvar bridge over the Tonle Sap, then left up
 * National Road 6 to CADT, and on past each later stop. Pure data, no three.js.
 *
 * Ground-plane coordinates as in `roadPath.ts`: -z is north (heading 0), +x is
 * east (heading π/2). Every stretch of road heads between north-east and
 * south (`ROUTE_LEGS`), so the road always runs left to right on screen. The
 * camera turns with the road (`driveCamera.ts`) and always looks from the
 * road's right-hand side, so the landmarks stand on its left, behind it,
 * never between the camera and the car.
 */

/** What stands at a stop. The order of `MAP_STOPS` follows the experience stops. */
export type LandmarkKind = "home" | "school" | "tutor" | "office" | "mentor" | "party";

export interface MapStop {
  kind: LandmarkKind;
  /** Road distance of the middle of the landmark's front. */
  s: number;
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
/** The tightest radius of the road's bends, which ease in and out of it: sweeping, never sharp. */
export const CORNER_RADIUS = 16;

/** Where the road begins, west of home: home, at (0, 0), is distance 0. */
export const ROUTE_START = -120;

/**
 * The road, stretch by stretch: compass heading in degrees and length to the
 * next corner. Headings stay above 45° and below 225°, so the road always
 * moves away from the river's line (`overRiver`) and crosses it once.
 */
const ROUTE_LEGS: readonly { heading: number; length: number }[] = [
  { heading: 90, length: 172 }, // 0: the lane past home and Angk Ta Saom market
  { heading: 125, length: 62 }, // 1: right onto National Road 3
  { heading: 95, length: 56 }, // 2: NR3 bends north towards the city
  { heading: 130, length: 86 }, // 3: Phnom Penh
  { heading: 62, length: 40 }, // 4: left, towards the river
  { heading: 135, length: 156 }, // 5: right, over the Chroy Changvar bridge
  { heading: 62, length: 80 }, // 6: left up National Road 6 to CADT
  { heading: 105, length: 60 }, // 7
  { heading: 70, length: 70 }, // 8
  { heading: 110, length: 64 }, // 9
  { heading: 75, length: 190 }, // 10: the last stop, then just enough road to fill the screen
];

const rad = (degrees: number) => (degrees * Math.PI) / 180;

/** The corners of the route, from its start. */
export const ROUTE: readonly { x: number; z: number }[] = (() => {
  const points = [{ x: ROUTE_START, z: 0 }];
  for (const { heading, length } of ROUTE_LEGS) {
    const last = points.at(-1)!;
    points.push({ x: last.x + Math.sin(rad(heading)) * length, z: last.z - Math.cos(rad(heading)) * length });
  }
  return points;
})();

/** The road's centreline, sampled (shared by the map and the drive). */
export const ROAD: RoadPath = cornerRoad({ points: ROUTE, radius: CORNER_RADIUS, startDistance: ROUTE_START });

/** Road distance of the point `along` units down stretch `leg` from its first corner. */
function legDistance(leg: number, along: number) {
  const from = ROUTE[leg]!;
  const heading = rad(ROUTE_LEGS[leg]!.heading);
  return nearestDistance(ROAD, from.x + Math.sin(heading) * along, from.z - Math.cos(heading) * along);
}

/**
 * A straight stretch of road as a local frame: local x is road distance
 * (from `s0`), local z the offset to the right of the road. The city and the
 * river are built in their frames, as if the road ran east along z = 0.
 */
export class RoadFrame {
  readonly x: number;
  readonly z: number;
  readonly heading: number;
  /** Rotation about y that turns the local frame into the world. */
  readonly turn: number;
  private readonly ax: number;
  private readonly az: number;

  constructor(readonly s0: number) {
    const point = sampleRoad(ROAD, s0, newRoadPoint());
    this.x = point.x;
    this.z = point.z;
    this.heading = point.heading;
    this.turn = Math.PI / 2 - point.heading;
    this.ax = Math.sin(point.heading);
    this.az = -Math.cos(point.heading);
  }

  /** World (x, z) of local (along, right). */
  toWorld(along: number, right: number) {
    const d = along - this.s0;
    return { x: this.x + this.ax * d - this.az * right, z: this.z + this.az * d + this.ax * right };
  }

  /** Local (along, right) of world (x, z). */
  toLocal(x: number, z: number) {
    const dx = x - this.x;
    const dz = z - this.z;
    return { along: this.s0 + dx * this.ax + dz * this.az, right: -dx * this.az + dz * this.ax };
  }

  /** Where a group must stand so its children, placed in local coordinates, land in the world. */
  get origin() {
    return this.toWorld(0, 0);
  }
}

/** Where the lane meets National Road 3. */
export const NR3_START = legDistance(1, 0);
/** Angk Ta Saom: the market town round home, along the lane to National Road 3. */
export const MARKET_END = NR3_START + 14;

/** Phnom Penh, on its own straight. */
export const CITY_START = legDistance(3, 12);
export const CITY_END = CITY_START + 50;
export const CITY_FRAME = new RoadFrame(CITY_START);

/**
 * The bridge stretch's middle crosses the Tonle Sap, which runs across the
 * whole map, square to the bridge, its water `RIVER_DEPTH` below the bank.
 * `RIVER_WEST` and `RIVER_EAST` are its banks as road distances.
 */
const RIVER_MIDDLE = legDistance(5, 78);
export const RIVER_WIDTH = 40;
export const RIVER_WEST = RIVER_MIDDLE - RIVER_WIDTH / 2;
export const RIVER_EAST = RIVER_MIDDLE + RIVER_WIDTH / 2;
export const RIVER_DEPTH = 2.4;
export const RIVER_FRAME = new RoadFrame(RIVER_MIDDLE);

/** Whether something `margin` wide at (x, z) would stand in the river or on its walls. */
export function overRiver(x: number, z: number, margin = 0) {
  const { along } = RIVER_FRAME.toLocal(x, z);
  return along > RIVER_WEST - margin - 0.8 && along < RIVER_EAST + margin + 0.8;
}

/**
 * The bridge climbs a ramp `BRIDGE_RAMP` long to `BRIDGE_RISE` above the bank,
 * crosses the river level, and comes down the same way: one climb, one descent.
 * Like the Chroy Changvar bridge, it stands high over the water, the car
 * ferries crossing below it on either side.
 */
export const BRIDGE_RISE = 8;
export const BRIDGE_RAMP = 36;
export const BRIDGE_WEST = RIVER_WEST - BRIDGE_RAMP;
export const BRIDGE_EAST = RIVER_EAST + BRIDGE_RAMP;

const smooth = (t: number) => t * t * (3 - 2 * t);

/** Height of the road's surface at road distance `s`: 0 everywhere but on the bridge. */
export function roadHeight(s: number): number {
  if (s <= BRIDGE_WEST || s >= BRIDGE_EAST) return 0;
  if (s < RIVER_WEST) return BRIDGE_RISE * smooth((s - BRIDGE_WEST) / BRIDGE_RAMP);
  if (s > RIVER_EAST) return BRIDGE_RISE * smooth((BRIDGE_EAST - s) / BRIDGE_RAMP);
  return BRIDGE_RISE;
}

/** The road's rise per unit of road distance at `s` (its slope in the direction of travel). */
export function roadGrade(s: number): number {
  return (roadHeight(s + 0.05) - roadHeight(s - 0.05)) / 0.1;
}

/**
 * Car ferries cross the river beside the bridge, from a landing on one bank
 * to the other and back, as the Tonle Sap's ferries do: each lane's distance
 * downstream of the bridge (the camera's side is downstream; the upstream
 * lane stays far enough off to show over the high deck), and how long a
 * ferry waits at a landing and takes to cross, in seconds.
 */
export const FERRY_LANES = [16, -32] as const;
export const FERRY_DOCKED = 5;
export const FERRY_CROSSING = 11;
/** The ferries' hull: length (across the river) and beam; the landings' link spans reach this far out from the bank. */
export const FERRY_LENGTH = 14;
export const FERRY_BEAM = 7.4;
export const LANDING_SPAN = 3.5;
/** Gap between a landing's tip and a docked ferry's hull, which its lowered ramp bridges. */
export const FERRY_RAMP = 1.8;

export interface FerryState {
  /** The middle of the hull, as a road distance along the bridge's straight. */
  x: number;
  /** How far down each ramp is, 0 (raised for sailing) … 1 (resting on the landing). */
  west: number;
  east: number;
}

/**
 * Where a ferry is `time` seconds into its round trip (`phase` shifts it):
 * waiting at the west landing with its ramp down, crossing (pulling away and
 * slowing in to dock smoothly), waiting at the east landing, and back.
 */
export function ferryAt(time: number, phase: number, out: FerryState): FerryState {
  const reach = LANDING_SPAN + FERRY_RAMP + FERRY_LENGTH / 2;
  const west = RIVER_WEST + reach;
  const east = RIVER_EAST - reach;
  const leg = FERRY_DOCKED + FERRY_CROSSING;
  const t = (((time + phase) % (2 * leg)) + 2 * leg) % (2 * leg);
  const outbound = t < leg;
  const u = outbound ? t : t - leg;
  // Ramp down once tied up, up again before casting off (1.2 s each way).
  const ramp = u < FERRY_DOCKED ? Math.min(smooth(Math.min(1, u / 1.2)), smooth(Math.min(1, (FERRY_DOCKED - u) / 1.2))) : 0;
  const crossed = u < FERRY_DOCKED ? 0 : smooth((u - FERRY_DOCKED) / FERRY_CROSSING);
  out.x = outbound ? west + (east - west) * crossed : east + (west - east) * crossed;
  out.west = outbound ? ramp : 0;
  out.east = outbound ? 0 : ramp;
  return out;
}

function stop(kind: LandmarkKind, s: number): MapStop {
  const point = sampleRoad(ROAD, s, newRoadPoint());
  return { kind, s, x: point.x, z: point.z, side: -1 };
}

/** Home first (no card), then one stop per experience, oldest first; all on the left. */
export const MAP_STOPS: readonly MapStop[] = [
  stop("home", 0),
  stop("school", legDistance(6, 42)),
  stop("tutor", legDistance(7, 30)),
  stop("office", legDistance(8, 35)),
  stop("mentor", legDistance(9, 32)),
  stop("party", legDistance(10, 36)),
];

/** The garage opening and the car's spot on the path, relative to the front pavement. */
export const HOME_GARAGE = { front: -7.5, opening: 4.4 } as const;
export const HOME_PARKED_Z = -4;

/**
 * What the roadside is like: Angk Ta Saom's market and shophouses round
 * home, rice fields and sugar palms along National Road 3, the city (Phnom
 * Penh) packed with buildings, open outskirts on National Road 6 round CADT,
 * then a town for the later stops.
 */
export type Zone = "market" | "country" | "city" | "outskirts" | "town";

/** Where each zone starts, by road distance; the first one also covers everything before it. */
export const ZONES: readonly { from: number; zone: Zone }[] = [
  { from: -Infinity, zone: "market" },
  { from: MARKET_END, zone: "country" },
  { from: CITY_START, zone: "city" },
  { from: CITY_END, zone: "outskirts" },
  { from: legDistance(7, 8), zone: "town" },
];

/** The zone at road distance `s`. */
export function zoneAt(s: number): Zone {
  let zone: Zone = ZONES[0]!.zone;
  for (const z of ZONES) if (s >= z.from) zone = z.zone;
  return zone;
}

/** The Khmer and Latin names printed on the Cambodian roadside signs. */
export const ROAD_PLACES = {
  home: { khmer: "អង្គតាសោម", latin: "ANGK TA SAOM" },
  city: { khmer: "ភ្នំពេញ", latin: "PHNOM PENH" },
  market: { khmer: "ផ្សារអង្គតាសោម", latin: "ANGK TA SAOM MARKET" },
  road3: { khmer: "ផ្លូវជាតិលេខ៣", latin: "NATIONAL ROAD 3" },
  road6: { khmer: "ផ្លូវជាតិលេខ៦", latin: "NATIONAL ROAD 6" },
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
