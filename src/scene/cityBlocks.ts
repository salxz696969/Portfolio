import { CITY_END, CITY_FRAME, CITY_START, PAVEMENT, STREET, seeded } from "./townLayout";

/**
 * Phnom Penh's blocks, built in the city's road frame (`CITY_FRAME`): x is
 * road distance along its straight and z the offset right of the road, as if
 * the road ran east along z = 0. The helpers below take world coordinates.
 */
export type Box = (x: number, y: number, z: number, width: number, height: number, depth: number, color: number) => void;

const ASPHALT = 0x50555e;
const PAVING = 0xbeb9af;
const WHITE = 0xf4f3ee;
const GLASS = [0x537687, 0x6c8898, 0x45637a, 0x607981];
const PLASTER = [0xd9c8b4, 0xe8dec8, 0xc2d0ca, 0xc1aaa1, 0xd3cec4, 0xd5c3a0];
const AWNING = [0x476b68, 0xb75c46, 0x466783, 0xb0894b, 0xf0e2ca];
const SIDE_STREET = 7;
const CURB = STREET / 2;
const NORTH_EDGE = -64;
const CITY_WIDTH = CITY_END - CITY_START;
const CITY_CENTER = CITY_START + CITY_WIDTH / 2;
/** One side street across the middle: the city is two blocks long, a short drive. */
export const CROSS_STREETS = [0.5].map((fraction) => CITY_START + CITY_WIDTH * fraction);
const HALF_SIDE_STREET = SIDE_STREET / 2;
const STREET_BLOCKS = [CITY_START - HALF_SIDE_STREET, ...CROSS_STREETS, CITY_END + HALF_SIDE_STREET];
const CITY_ROADS = [
  ...CROSS_STREETS.map((x) => ({ x, z: (NORTH_EDGE - CURB) / 2, width: SIDE_STREET, depth: -CURB - NORTH_EDGE })),
  // End each east–west segment at the cross street so the asphalt meets at
  // the intersection without overlapping faces.
  ...STREET_BLOCKS.slice(1).flatMap((end, i) => {
    const left = STREET_BLOCKS[i]! + HALF_SIDE_STREET;
    const right = end - HALF_SIDE_STREET;
    return [-23, -44].map((z) => ({ x: (left + right) / 2, z, width: right - left, depth: SIDE_STREET }));
  }),
];

/** Whether world (x, z) is within `margin` of a side street's crossing with the route. */
export function nearCityJunction(x: number, z: number, margin = 0) {
  const { along, right } = CITY_FRAME.toLocal(x, z);
  if (Math.abs(right) > STREET) return false;
  return CROSS_STREETS.some((street) => Math.abs(street - along) < SIDE_STREET / 2 + margin);
}

/** Whether a roadside object's footprint would overlap a city street. */
export function overlapsCityStreet(x: number, z: number, radius: number) {
  const { along, right } = CITY_FRAME.toLocal(x, z);
  return CITY_ROADS.some((road) => {
    const dx = Math.max(0, Math.abs(along - road.x) - road.width / 2);
    const dz = Math.max(0, Math.abs(right - road.z) - road.depth / 2);
    return Math.hypot(dx, dz) <= radius;
  });
}

/** Whether a footprint would land in the city's blocks, which fill its frame from its first street to its last. */
export function insideCity(x: number, z: number, radius: number) {
  const { along, right } = CITY_FRAME.toLocal(x, z);
  return along > CITY_START - HALF_SIDE_STREET - radius && along < CITY_END + HALF_SIDE_STREET + radius &&
    right > NORTH_EDGE - 8 - radius && right < 16 + radius;
}

/** Phnom Penh, on its own straight, before the turns to the river. */
export function cityBlocks(box: Box) {
  const random = seeded(550);
  const pick = (colors: readonly number[]) => colors[Math.floor(random() * colors.length)]!;
  // Build behind the far pavement. The foreground stays low so the car remains visible.
  box(CITY_CENTER, -0.016, -35, CITY_WIDTH, 0.012, 59, PAVING);
  box(CITY_CENTER, -0.016, 10, CITY_WIDTH, 0.012, 11, 0xc3bdb0);
  for (const road of CITY_ROADS) box(road.x, -0.002, road.z, road.width, 0.008, road.depth, ASPHALT);
  for (const x of CROSS_STREETS) {
    for (let i = -3; i <= 3; i++) {
      box(x + i * 0.85, 0.016, -5.3, 0.42, 0.006, 1.55, WHITE);
      box(x + i * 0.85, 0.016, -19.6, 0.42, 0.006, 1.3, WHITE);
    }
    // Road markings tie the side street to the route.
    for (const side of [-1, 1]) {
      for (let i = 0; i < 8; i++) {
        box(x + side * 5.5, 0.026, -3.15 + i * 0.9, 1.7, 0.004, 0.32, WHITE);
      }
    }
  }

  for (let i = 1; i < STREET_BLOCKS.length; i++) {
    const left = STREET_BLOCKS[i - 1]! + HALF_SIDE_STREET + PAVEMENT;
    const right = STREET_BLOCKS[i]! - HALF_SIDE_STREET - PAVEMENT;
    const width = right - left;
    const center = (right + left) / 2;
    box(center, -0.01, -12.6, width + 2, 0.07, 13.1, 0xd7d0c2);

    shophouses(box, random, left, right, -7.8);

    // Mid-rise concrete blocks and a staggered skyline behind them.
    for (const side of [-1, 1]) {
      const x = center + side * width * 0.25;
      office(box, x, -33 - random() * 3, width * 0.4, 9.5 + random() * 6, 11, pick(PLASTER), pick(GLASS));
      const tall = 18 + random() * 13;
      const z = -53 - random() * 5;
      const towerWidth = width * (0.25 + random() * 0.12);
      office(box, x, z, towerWidth, tall, 10, pick(PLASTER), pick(GLASS));
      if (side < 0) {
        box(x, tall, z - 0.8, towerWidth * 0.67, 2.35, 7.5, 0x9ea9ab);
        box(x + 0.8, tall + 2.35, z - 1.4, 0.16, 2.6, 0.16, 0x667780);
      } else {
        box(x, tall + 0.15, z, towerWidth + 0.35, 0.3, 10.3, 0x919b9d);
      }
    }
  }
}

/**
 * A row of narrow adjoining shophouses from x `left` to `right`, their fronts
 * at z `front` facing +z (the road), with shop fronts, awnings and upper
 * balconies; `floors` is the most storeys over the shop (0 for single-storey shops).
 */
export function shophouses(box: Box, random: () => number, left: number, right: number, front: number, floors = 2) {
  const pick = (colors: readonly number[]) => colors[Math.floor(random() * colors.length)]!;
  const width = right - left;
  {
    const shops = Math.round(width / 4.4);
    const bay = width / shops;
    for (let j = 0; j < shops; j++) {
      const x = left + bay * (j + 0.5);
      const height = floors > 0 ? 5.2 + Math.floor(random() * (floors + 1)) * 2.05 : 3.2;
      const wall = pick(PLASTER);
      box(x, 0.06, front - 4, bay - 0.08, height, 8, wall);
      box(x, height + 0.06, front - 4, bay, 0.24, 8.25, 0x93989b);
      const shopGlass = pick(GLASS);
      box(x - bay * 0.11, 0.28, front + 0.04, bay * 0.55, 1.7, 0.15, shopGlass);
      box(x + bay * 0.3, 0.16, front + 0.06, bay * 0.21, 1.82, 0.15, 0x42575a);
      box(x - bay * 0.11, 0.36, front + 0.13, 0.075, 1.62, 0.055, wall);
      const awning = pick(AWNING);
      if (j % 4 !== 2) {
        box(x, 2.13, front + 0.6, bay - 0.15, 0.16, 1.45, awning);
        box(x, 2.02, front + 1.29, bay - 0.15, 0.14, 0.07, awning);
        if (j % 4 === 0) {
          for (const stripe of [-1, 0, 1])
            box(x + stripe * bay * 0.28, 2.29, front + 0.6, bay * 0.12, 0.012, 1.43, 0xe6dbbd);
        }
      }
      for (let y = 3; y < height - 1; y += 2.05) {
        const glass = pick(GLASS);
        for (const side of [-1, 1]) box(x + side * bay * 0.2, y, front + 0.04, bay * 0.31, 1.11, 0.1, glass);
        if (j % 3 !== 1) {
          box(x, y - 0.11, front + 0.38, bay - 0.7, 0.14, 0.82, wall);
          box(x, y + 0.3, front + 0.75, bay - 0.7, 0.085, 0.09, 0x758180);
          for (const side of [-1, 1]) box(x + side * (bay / 2 - 0.42), y, front + 0.75, 0.075, 0.32, 0.09, 0x758180);
        }
      }
      if (j % 3 === 0 && floors > 0) box(x + bay * 0.15, height + 0.3, front - 5, 1.65, 0.82, 1.75, 0x9b9b93);
    }
  }
}

function office(box: Box, x: number, z: number, w: number, h: number, d: number, wall: number, glass: number) {
  box(x, 0, z, w, h, d, wall);
  for (let y = 2.6; y < h - 1; y += 2.2) {
    box(x, y, z + d / 2 + 0.04, w - 0.8, 1.3, 0.12, glass);
    box(x + w / 2 + 0.04, y, z, 0.12, 1.3, d - 0.8, glass);
  }
  for (const side of [-1, 1]) box(x + side * w / 6, 0, z + d / 2 + 0.09, 0.24, h, 0.18, wall);
  box(x, 0, z + d / 2, w * 0.7, 0.22, 2.2, 0xaaa69f);
}
