/**
 * The experience map: a town of square blocks with streets between them, some
 * streets closed off so it reads as a maze, and the route the car drives
 * through it from home past each experience stop. Pure data, no three.js.
 *
 * Ground-plane coordinates as in `roadPath.ts`: -z is north (heading 0), +x is
 * east (heading π/2). The camera looks at the map from the south-west, so
 * whatever stands north or east of a street is behind it, never in front of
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

/** Distance between neighbouring street centrelines. */
export const BLOCK = 40;
/** Width of a street, kerb to kerb. */
export const STREET = 8;
/** Radius the route's corners are rounded with. */
export const CORNER_RADIUS = 4.5;

/** Street centrelines: x = GRID_X0 + i * BLOCK, z = GRID_Z0 - j * BLOCK. */
export const GRID_X0 = -130;
export const GRID_Z0 = 80;
export const GRID_COLUMNS = 9;
export const GRID_ROWS = 8;

/** The car's route, corner by corner; it starts at home and leaves the map heading east. */
export const ROUTE: readonly { x: number; z: number }[] = [
  { x: -50, z: 0 },
  { x: 30, z: 0 },
  { x: 30, z: -40 },
  { x: 70, z: -40 },
  { x: 70, z: -80 },
  { x: 30, z: -80 },
  { x: 30, z: -120 },
  { x: 190, z: -120 },
];

/** Road distance of the first route point: home, at (0, 0), is distance 0. */
export const ROUTE_START = -50;

/** Home first (no card), then one stop per experience, oldest first. */
export const MAP_STOPS: readonly MapStop[] = [
  { kind: "home", x: 0, z: 0, side: -1 },
  { kind: "school", x: 30, z: -20, side: 1 },
  { kind: "tutor", x: 50, z: -40, side: -1 },
  { kind: "office", x: 70, z: -60, side: 1 },
  { kind: "mentor", x: 50, z: -80, side: 1 },
  { kind: "party", x: 50, z: -120, side: -1 },
];

/** A block: the square between four street centrelines, `[column, row]`. */
export interface MapBlock {
  column: number;
  row: number;
  /** Centre on the ground plane. */
  x: number;
  z: number;
  /** Which sides are joined to the neighbouring block (the street between them is closed). */
  open: { east: boolean; south: boolean; west: boolean; north: boolean };
}

const lineX = (i: number) => GRID_X0 + i * BLOCK;
const lineZ = (j: number) => GRID_Z0 - j * BLOCK;

/** Whether the street from (x1, z1) to (x2, z2), one block long, is part of the route. */
export function onRoute(x1: number, z1: number, x2: number, z2: number): boolean {
  const midX = (x1 + x2) / 2;
  const midZ = (z1 + z2) / 2;
  for (let i = 1; i < ROUTE.length; i++) {
    const a = ROUTE[i - 1]!;
    const b = ROUTE[i]!;
    const alongX = a.z === b.z && midZ === a.z;
    const alongZ = a.x === b.x && midX === a.x;
    if (alongX && midX > Math.min(a.x, b.x) && midX < Math.max(a.x, b.x)) return true;
    if (alongZ && midZ > Math.min(a.z, b.z) && midZ < Math.max(a.z, b.z)) return true;
  }
  return false;
}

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

/**
 * Every block of the grid. About a third of the streets that the route does
 * not use are closed, joining the blocks on either side, which turns the grid
 * into a maze of dead ends and long blocks.
 */
export function mazeBlocks(closeShare = 0.35, seed = 7): MapBlock[] {
  const random = seeded(seed);
  const blocks: MapBlock[] = [];
  for (let row = 0; row < GRID_ROWS - 1; row++) {
    for (let column = 0; column < GRID_COLUMNS - 1; column++) {
      blocks.push({
        column,
        row,
        x: (lineX(column) + lineX(column + 1)) / 2,
        z: (lineZ(row) + lineZ(row + 1)) / 2,
        open: { east: false, south: false, west: false, north: false },
      });
    }
  }
  const at = (column: number, row: number) => blocks[row * (GRID_COLUMNS - 1) + column];
  for (const block of blocks) {
    const { column, row } = block;
    // The street east of this block runs along x = lineX(column + 1).
    const east = at(column + 1, row);
    if (column + 1 < GRID_COLUMNS - 1 && east) {
      const x = lineX(column + 1);
      if (!onRoute(x, lineZ(row), x, lineZ(row + 1)) && random() < closeShare) {
        block.open.east = true;
        east.open.west = true;
      }
    }
    // Rows run north (-z): the street north of this block runs along z = lineZ(row + 1).
    const north = at(column, row + 1);
    if (row + 1 < GRID_ROWS - 1 && north) {
      const z = lineZ(row + 1);
      if (!onRoute(lineX(column), z, lineX(column + 1), z) && random() < closeShare) {
        block.open.north = true;
        north.open.south = true;
      }
    }
  }
  return blocks;
}

/** The block a point lies in, if any. */
export function blockAt(blocks: readonly MapBlock[], x: number, z: number): MapBlock | undefined {
  return blocks.find((b) => Math.abs(b.x - x) < BLOCK / 2 && Math.abs(b.z - z) < BLOCK / 2);
}

/** Edges of the grid, for the ground beneath it. */
export const GRID_BOUNDS = {
  minX: GRID_X0,
  maxX: lineX(GRID_COLUMNS - 1),
  minZ: lineZ(GRID_ROWS - 1),
  maxZ: GRID_Z0,
};
