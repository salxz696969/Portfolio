import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  Quaternion,
  Vector3,
} from "three";
import { disposeTree } from "./dispose";
import { Kit, SHAPES, buildLandmark, type Landmark } from "./landmarks";
import {
  BLOCK,
  GRID_BOUNDS,
  MAP_STOPS,
  ROUTE,
  STREET,
  mazeBlocks,
  type MapBlock,
} from "./mazeLayout";
import { nearestDistance, newRoadPoint, pathEnd, sampleRoad, type RoadPath } from "./roadPath";
import { radialGlow, routeTexture } from "./textures";

/** Width of the route's dashed centre line. */
const LINE_WIDTH = 0.32;
/** One dash of the centre line covers this much road. */
const DASH_LENGTH = 4;
const SIDEWALK_HEIGHT = 0.2;
const GRASS_INSET = 1.6;
const LAMP_SPACING = 16;

/** A flat strip `width` wide along the path at height `y`, textured lengthwise by road distance. */
function ribbon(path: RoadPath, width: number, y: number, tile: number): BufferGeometry {
  const n = path.x.length;
  const positions = new Float32Array(n * 6);
  const normals = new Float32Array(n * 6);
  const uvs = new Float32Array(n * 4);
  const index: number[] = [];
  const half = width / 2;
  for (let i = 0; i < n; i++) {
    const heading = path.heading[i]!;
    // Unit vector to the right of the direction of travel.
    const rx = Math.cos(heading);
    const rz = Math.sin(heading);
    const x = path.x[i]!;
    const z = path.z[i]!;
    positions.set([x - rx * half, y, z - rz * half, x + rx * half, y, z + rz * half], i * 6);
    normals.set([0, 1, 0, 0, 1, 0], i * 6);
    const v = (path.start + i * path.step) / tile;
    uvs.set([0, v, 1, v], i * 4);
    if (i > 0) {
      const a = (i - 1) * 2;
      const b = i * 2;
      index.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  return geometry;
}

/** Instanced boxes (or other unit shapes) collected first, then built in one mesh. */
class Batch {
  private readonly matrices: Matrix4[] = [];
  private readonly colors: Color[] = [];
  private readonly position = new Vector3();
  private readonly rotation = new Quaternion();
  private readonly scale = new Vector3();
  private readonly up = new Vector3(0, 1, 0);

  /** A unit shape scaled to (w, h, d), its base at y (centred shapes are lifted by h / 2). */
  add(x: number, y: number, z: number, w: number, h: number, d: number, color: Color | number, turn = 0, centred = true) {
    this.position.set(x, centred ? y + h / 2 : y, z);
    this.rotation.setFromAxisAngle(this.up, turn);
    this.scale.set(w, h, d);
    this.matrices.push(new Matrix4().compose(this.position, this.rotation, this.scale));
    this.colors.push(color instanceof Color ? color : new Color(color));
  }

  build(geometry: BufferGeometry, material: MeshLambertMaterial | MeshBasicMaterial): InstancedMesh {
    const mesh = new InstancedMesh(geometry, material, Math.max(1, this.matrices.length));
    this.matrices.forEach((matrix, i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, this.colors[i]!);
    });
    mesh.count = this.matrices.length;
    return mesh;
  }
}

/**
 * The experience map, seen from above: a maze of town blocks with the route
 * marked down the middle of its streets, a landmark at home and at each
 * experience stop, street lamps along the route, and filler houses and trees.
 * `setNight` lights the windows and lamps.
 */
export class MazeMap {
  readonly group = new Group();

  private readonly kit = new Kit();
  private readonly landmarks: Landmark[] = [];
  /** Road distance of each landmark, home first. */
  private readonly distances: number[] = [];
  private presence = 1;
  private night = 0;

  constructor(path: RoadPath, monoFont: string) {
    const kit = this.kit;
    const blocks = mazeBlocks();
    const point = newRoadPoint();

    this.buildGround(path);
    this.buildBlocks(blocks);

    // Landmarks on the kerb at their stops, facing the road.
    const footprints: { x: number; z: number; radius: number }[] = [];
    for (const stop of MAP_STOPS) {
      const s = nearestDistance(path, stop.x, stop.z);
      this.distances.push(s);
      sampleRoad(path, s, point);
      const rx = Math.cos(point.heading) * stop.side;
      const rz = Math.sin(point.heading) * stop.side;
      const landmark = buildLandmark(stop.kind, kit, monoFont);
      const edge = STREET / 2;
      landmark.group.position.set(point.x + rx * edge, SIDEWALK_HEIGHT, point.z + rz * edge);
      landmark.group.rotation.y = Math.atan2(-rx, -rz);
      this.group.add(landmark.group);
      this.landmarks.push(landmark);
      const cx = point.x + rx * (edge + landmark.depth / 2);
      const cz = point.z + rz * (edge + landmark.depth / 2);
      footprints.push({ x: cx, z: cz, radius: 17 });
    }

    this.buildTown(blocks, footprints);
    this.buildLamps(path);
  }

  /** Grass all round, asphalt under the grid and along the road out of town, and the route's centre line. */
  private buildGround(path: RoadPath) {
    const kit = this.kit;
    const { minX, maxX, minZ, maxZ } = GRID_BOUNDS;
    const grass = new Mesh(new PlaneGeometry(1400, 1400).rotateX(-Math.PI / 2), kit.solid(0x6f9a4f));
    grass.position.set((minX + maxX) / 2, -0.06, (minZ + maxZ) / 2);
    const pad = STREET / 2;
    const asphalt = kit.solid(0x50555e);
    const town = new Mesh(
      new PlaneGeometry(maxX - minX + 2 * pad, maxZ - minZ + 2 * pad).rotateX(-Math.PI / 2),
      asphalt,
    );
    town.position.set((minX + maxX) / 2, -0.03, (minZ + maxZ) / 2);
    this.group.add(grass, town);

    // The road out of town, past the last route corner.
    const last = ROUTE.at(-1)!;
    const before = ROUTE.at(-2)!;
    const out = 400;
    const dx = Math.sign(last.x - before.x);
    const dz = Math.sign(last.z - before.z);
    const exit = new Mesh(
      new PlaneGeometry(dx ? out : STREET, dz ? out : STREET).rotateX(-Math.PI / 2),
      asphalt,
    );
    exit.position.set(last.x + (dx * out) / 2, -0.03, last.z + (dz * out) / 2);
    this.group.add(exit);

    const line = new Mesh(
      ribbon(path, LINE_WIDTH, 0.01, DASH_LENGTH),
      kit.track(
        new MeshBasicMaterial({
          map: routeTexture(),
          alphaTest: 0.5,
          toneMapped: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
        }),
      ),
    );
    this.group.add(line);
  }

  /**
   * Each block is a raised pavement slab with a lawn on it. Where a street is
   * closed the slabs of the two blocks meet across it.
   */
  private buildBlocks(blocks: readonly MapBlock[]) {
    const kit = this.kit;
    const slabs = new Batch();
    const lawns = new Batch();
    const half = BLOCK / 2;
    const inner = half - STREET / 2;
    for (const block of blocks) {
      const { open } = block;
      const west = open.west ? half : inner;
      const east = open.east ? half : inner;
      const north = open.north ? half : inner;
      const south = open.south ? half : inner;
      const x = block.x + (east - west) / 2;
      const z = block.z + (south - north) / 2;
      slabs.add(x, 0, z, west + east, SIDEWALK_HEIGHT, north + south, 0xcfc9bd);
      const gw = (open.west ? half : inner - GRASS_INSET) + (open.east ? half : inner - GRASS_INSET);
      const gn = (open.north ? half : inner - GRASS_INSET) + (open.south ? half : inner - GRASS_INSET);
      const gx = block.x + ((open.east ? half : inner - GRASS_INSET) - (open.west ? half : inner - GRASS_INSET)) / 2;
      const gz = block.z + ((open.south ? half : inner - GRASS_INSET) - (open.north ? half : inner - GRASS_INSET)) / 2;
      lawns.add(gx, 0, gz, gw, SIDEWALK_HEIGHT + 0.02, gn, 0x86b35e);
    }
    this.group.add(
      slabs.build(SHAPES.BOX, kit.track(new MeshLambertMaterial())),
      lawns.build(SHAPES.BOX, kit.track(new MeshLambertMaterial())),
    );
  }

  /** Houses along the streets and trees in the gardens, everywhere but the landmarks' blocks. */
  private buildTown(blocks: readonly MapBlock[], footprints: { x: number; z: number; radius: number }[]) {
    const kit = this.kit;
    const random = kit.random;
    const walls = new Batch();
    const flatRoofs = new Batch();
    const hipRoofs = new Batch();
    const trunks = new Batch();
    const crowns = new Batch();
    const wallTints = [0xf4efe6, 0xe9dcc8, 0xd9e4ec, 0xf0d9cf, 0xe3e8d6, 0xcfd6e0];
    const roofTints = [0xc8553d, 0x8a8f99, 0x5b6b80, 0xa86a4a, 0x6d7a5c];
    const crownTints = [0x5f9e4f, 0x4f8c45, 0x6dab55, 0x3f7a3f];
    const clear = (x: number, z: number, room: number) =>
      footprints.every((f) => Math.hypot(f.x - x, f.z - z) > f.radius + room);

    const tree = (x: number, z: number) => {
      const size = 0.8 + random() * 0.6;
      trunks.add(x, SIDEWALK_HEIGHT, z, 0.35 * size, 1.4 * size, 0.35 * size, 0x6b4a33);
      crowns.add(x, SIDEWALK_HEIGHT + 1.1 * size, z, 2.4 * size, 2.2 * size, 2.4 * size, kit.pick(crownTints), random() * 3);
    };

    const inner = BLOCK / 2 - STREET / 2 - 1.2;
    const lot = 10;
    for (const block of blocks) {
      // Lots of `lot` × `lot` units; the ones along a street get a building.
      const cells = Math.floor((inner * 2) / lot);
      for (let i = 0; i < cells; i++) {
        for (let j = 0; j < cells; j++) {
          const x = block.x - inner + (i + 0.5) * ((inner * 2) / cells);
          const z = block.z - inner + (j + 0.5) * ((inner * 2) / cells);
          const edgeW = i === 0 && !block.open.west;
          const edgeE = i === cells - 1 && !block.open.east;
          const edgeN = j === 0 && !block.open.north;
          const edgeS = j === cells - 1 && !block.open.south;
          if (!clear(x, z, 4)) continue;
          if ((edgeW || edgeE || edgeN || edgeS) && random() < 0.85) {
            const w = 5 + random() * 3.5;
            const d = 5 + random() * 3.5;
            const tall = random() < 0.25;
            const h = tall ? 7 + random() * 9 : 2.8 + random() * 2.4;
            // Face the street it stands on.
            const turn = edgeN ? 0 : edgeS ? Math.PI : edgeW ? Math.PI / 2 : -Math.PI / 2;
            walls.add(x, SIDEWALK_HEIGHT, z, w, h, d, kit.pick(wallTints), turn);
            if (tall || random() < 0.4) {
              flatRoofs.add(x, SIDEWALK_HEIGHT + h, z, w + 0.3, 0.3, d + 0.3, kit.pick([0x8a8f99, 0x6c7380, 0x9aa0a6]), turn);
            } else {
              hipRoofs.add(x, SIDEWALK_HEIGHT + h, z, w + 0.8, 1.6 + random(), d + 0.8, kit.pick(roofTints), turn, false);
            }
          } else if (random() < 0.7) {
            tree(x + (random() - 0.5) * 4, z + (random() - 0.5) * 4);
            if (random() < 0.4) tree(x + (random() - 0.5) * 6, z + (random() - 0.5) * 6);
          }
        }
      }
    }

    const facade = kit.facade("#ffffff", 4, 3, 0.4);
    this.group.add(
      walls.build(SHAPES.BOX, facade),
      flatRoofs.build(SHAPES.BOX, kit.track(new MeshLambertMaterial())),
      hipRoofs.build(SHAPES.PYRAMID, kit.track(new MeshLambertMaterial())),
      trunks.build(SHAPES.POST, kit.track(new MeshLambertMaterial())),
      crowns.build(SHAPES.CROWN, kit.track(new MeshLambertMaterial({ flatShading: true }))),
    );
  }

  /** Street lamps on the pavement along the route, left of the car, glowing at night. */
  private buildLamps(path: RoadPath) {
    const kit = this.kit;
    const posts = new Batch();
    const heads = new Batch();
    const pools = new Batch();
    const point = newRoadPoint();
    const ahead = newRoadPoint();
    const behind = newRoadPoint();
    const out = STREET / 2 + 0.7;
    for (let s = path.start + 8; s < pathEnd(path); s += LAMP_SPACING) {
      sampleRoad(path, s, point);
      // Not on a corner, where the pavement turns away.
      sampleRoad(path, s + 7, ahead);
      sampleRoad(path, s - 7, behind);
      if (Math.abs(ahead.heading - behind.heading) > 0.05) continue;
      const rx = Math.cos(point.heading);
      const rz = Math.sin(point.heading);
      const x = point.x - rx * out;
      const z = point.z - rz * out;
      posts.add(x, SIDEWALK_HEIGHT, z, 0.14, 3.2, 0.14, 0x2b3445);
      heads.add(x + rx * 0.5, SIDEWALK_HEIGHT + 3.15, z + rz * 0.5, 0.9, 0.18, 0.4, 0xfff3d6, -point.heading);
      pools.add(x + rx * 1.2, SIDEWALK_HEIGHT + 0.05, z + rz * 1.2, 7, 1, 7, 0xffffff);
    }
    const poolMaterial = new MeshBasicMaterial({
      map: radialGlow("#ffcf8a", 0.9),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: AdditiveBlending,
      toneMapped: false,
    });
    kit.pools.push(poolMaterial);
    const head = kit.lit(0xfff3d6, 0xffd38a, 2.4);
    this.group.add(
      posts.build(SHAPES.POST, kit.track(new MeshLambertMaterial())),
      heads.build(SHAPES.BOX, head),
      pools.build(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), poolMaterial),
    );
  }

  setPresence(presence: number) {
    this.presence = presence;
    this.group.visible = presence > 0.001;
    for (const material of this.kit.materials) {
      material.opacity = (material.userData.baseOpacity as number) * presence;
    }
    this.applyPools();
  }

  /** 0 by day … 1 at night: windows, lamps and party lights glow. */
  setNight(night: number) {
    if (Math.abs(night - this.night) < 1e-3) return;
    this.night = night;
    for (const { material, strength } of this.kit.nightGlow) material.emissiveIntensity = strength * night;
    this.applyPools();
  }

  private applyPools() {
    const opacity = 0.9 * this.night * this.presence;
    for (const material of this.kit.pools) material.opacity = opacity;
  }

  /** Number of experience stops (home has no card). */
  get stops() {
    return this.landmarks.length - 1;
  }

  /** Road distance of experience stop `index`. */
  signDistance(index: number) {
    return this.distances[index + 1] ?? Infinity;
  }

  /** World position above experience stop `index`'s landmark, where its card hangs. */
  signAnchor(index: number, out: Vector3) {
    const landmark = this.landmarks[index + 1];
    return landmark ? landmark.anchor.getWorldPosition(out) : out.set(0, -1e4, 0);
  }

  dispose() {
    disposeTree(this.group);
  }
}

