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
import { Kit, MODEL_SCALE, SHAPES, buildLandmark, type Landmark } from "./landmarks";
import type { TownModels } from "./townModels";
import { MAP_STOPS, PAVEMENT, STREET } from "./townLayout";
import { distanceToRoad, nearestDistance, newRoadPoint, pathEnd, sampleRoad, type RoadPath } from "./roadPath";
import { radialGlow, routeTexture } from "./textures";

/** Width of the route's dashed centre line. */
const LINE_WIDTH = 0.32;
/** One dash of the centre line covers this much road. */
const DASH_LENGTH = 4;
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

interface Footprint {
  x: number;
  z: number;
  radius: number;
}

/**
 * The experience map: one road through a small town, with its centre line
 * marked, a landmark at home and at each experience stop on the far side,
 * street lamps, and houses and trees along both sides (low ones on the
 * camera's side). `setNight` lights the windows and lamps.
 */
export class TownMap {
  readonly group = new Group();

  private readonly kit: Kit;
  private readonly landmarks: Landmark[] = [];
  /** Road distance of each landmark, home first. */
  private readonly distances: number[] = [];
  private presence = 1;
  private night = 0;

  /** Without `models` the town is built from plain shapes. */
  constructor(path: RoadPath, monoFont: string, models?: TownModels) {
    this.kit = new Kit(models);
    const kit = this.kit;
    const point = newRoadPoint();

    this.buildGround(path);

    // Landmarks behind the pavement at their stops, facing the road.
    const taken: Footprint[] = [];
    const edge = STREET / 2 + PAVEMENT;
    for (const stop of MAP_STOPS) {
      const s = nearestDistance(path, stop.x, stop.z);
      this.distances.push(s);
      sampleRoad(path, s, point);
      const rx = Math.cos(point.heading) * stop.side;
      const rz = Math.sin(point.heading) * stop.side;
      const landmark = buildLandmark(stop.kind, kit, monoFont);
      landmark.group.position.set(point.x + rx * edge, 0.01, point.z + rz * edge);
      landmark.group.rotation.y = Math.atan2(-rx, -rz);
      this.group.add(landmark.group);
      this.landmarks.push(landmark);
      taken.push({
        x: point.x + rx * (edge + landmark.depth / 2),
        z: point.z + rz * (edge + landmark.depth / 2),
        radius: 16,
      });
    }

    this.buildTown(path, taken);
    this.buildLamps(path);
  }

  /** Grass all round, the road with its pavements, and its dashed centre line. */
  private buildGround(path: RoadPath) {
    const kit = this.kit;
    const mid = Math.floor(path.x.length / 2);
    const grass = new Mesh(new PlaneGeometry(3000, 3000).rotateX(-Math.PI / 2), kit.solid(0x6f9a4f));
    grass.position.set(path.x[mid]!, -0.02, path.z[mid]!);
    const pavement = new Mesh(ribbon(path, STREET + 2 * PAVEMENT, 0, 1), kit.solid(0xcfc9bd));
    const road = new Mesh(ribbon(path, STREET, 0.01, 1), kit.solid(0x50555e));
    const line = new Mesh(
      ribbon(path, LINE_WIDTH, 0.02, DASH_LENGTH),
      kit.track(new MeshBasicMaterial({ map: routeTexture(), alphaTest: 0.5, toneMapped: false })),
    );
    this.group.add(grass, pavement, road, line);
  }

  /**
   * Houses along both sides of the road, facing it, and trees behind them.
   * On the camera's side (south) only low houses, set back, so nothing hides the car.
   */
  private buildTown(path: RoadPath, taken: Footprint[]) {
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
    const point = newRoadPoint();
    const edge = STREET / 2 + PAVEMENT;

    /** Claims a round plot if it is clear of the road and of everything placed so far. */
    const claim = (x: number, z: number, radius: number) => {
      if (distanceToRoad(path, x, z) < edge + radius + 0.5) return false;
      if (taken.some((t) => Math.hypot(t.x - x, t.z - z) < t.radius + radius)) return false;
      taken.push({ x, z, radius });
      return true;
    };
    // Kenney models when loaded, one instanced mesh per model.
    const models = kit.models;
    const placed = new Map<string, Batch>();
    const footprint = (key: string) => {
      const shape = models?.geometry(key);
      if (!shape) return null;
      shape.geometry.computeBoundingBox();
      const box = shape.geometry.boundingBox!;
      return { w: (box.max.x - box.min.x) * MODEL_SCALE, d: (box.max.z - box.min.z) * MODEL_SCALE };
    };
    const houses = models?.keys("house-").filter((key) => footprint(key)) ?? [];
    // The school's and the office's buildings stay unique to them.
    const shops = models?.keys("shop-").filter((key) => key !== "shop-n" && key !== "shop-j" && footprint(key)) ?? [];
    const placeModel = (key: string, x: number, z: number, turn: number, scale = MODEL_SCALE) => {
      let batch = placed.get(key);
      if (!batch) placed.set(key, (batch = new Batch()));
      batch.add(x, 0, z, scale, scale, scale, 0xffffff, turn, false);
    };
    const trees = ["tree-large", "tree-small"].filter((key) => footprint(key));

    const tree = (x: number, z: number) => {
      const size = 0.8 + random() * 0.6;
      if (!claim(x, z, 1.2 * size)) return;
      if (trees.length) {
        placeModel(kit.pick(trees), x, z, random() * 6, MODEL_SCALE * size);
        return;
      }
      trunks.add(x, 0, z, 0.35 * size, 1.4 * size, 0.35 * size, 0x6b4a33);
      crowns.add(x, 1.1 * size, z, 2.4 * size, 2.2 * size, 2.4 * size, kit.pick(crownTints), random() * 3);
    };

    /** A Kenney house (or, on the far side, sometimes a taller shop) facing the road. */
    const building = (near: boolean, px: number, pz: number, rx: number, rz: number, turn: number) => {
      const key = !near && shops.length && random() < 0.3 ? kit.pick(shops) : kit.pick(houses);
      const size = footprint(key)!;
      const out = edge + (near ? 4 : 1.5) + size.d / 2;
      const x = px + rx * out;
      const z = pz + rz * out;
      if (claim(x, z, Math.hypot(size.w, size.d) / 2)) placeModel(key, x, z, turn);
    };

    const end = pathEnd(path);
    for (let s = path.start; s < end; s += 9) {
      sampleRoad(path, s, point);
      for (const side of [-1, 1]) {
        const rx = Math.cos(point.heading) * side;
        const rz = Math.sin(point.heading) * side;
        // The camera looks from the south: keep that side low.
        const near = rz > 0.5;
        const turn = Math.atan2(-rx, -rz);
        if (houses.length) {
          if (random() < (near ? 0.35 : 0.75)) building(near, point.x, point.z, rx, rz, turn);
        } else {
          plainBuilding(near, rx, rz, turn);
        }
        // Gardens and woods behind, thinning out with distance.
        for (let k = 0; k < 3; k++) {
          const back = edge + 10 + random() * (near ? 25 : 60);
          const along = (random() - 0.5) * 9;
          tree(
            point.x + rx * back + Math.sin(point.heading) * along,
            point.z + rz * back - Math.cos(point.heading) * along,
          );
        }
      }
    }

    /** A box house with a flat or hipped roof, without the models. */
    function plainBuilding(near: boolean, rx: number, rz: number, turn: number) {
      const w = 5 + random() * 3.5;
      const d = 5 + random() * 3.5;
      const out = edge + (near ? 4 : 1.5) + d / 2;
      const x = point.x + rx * out;
      const z = point.z + rz * out;
      if (random() < (near ? 0.35 : 0.7) && claim(x, z, Math.hypot(w, d) / 2)) {
        const tall = !near && random() < 0.25;
        const h = tall ? 7 + random() * 8 : 2.6 + random() * (near ? 1 : 2.4);
        walls.add(x, 0, z, w, h, d, kit.pick(wallTints), turn);
        if (tall || random() < 0.35) {
          flatRoofs.add(x, h, z, w + 0.3, 0.3, d + 0.3, kit.pick([0x8a8f99, 0x6c7380, 0x9aa0a6]), turn);
        } else {
          hipRoofs.add(x, h, z, w + 0.8, 1.4 + random(), d + 0.8, kit.pick(roofTints), turn, false);
        }
      }
    }

    for (const [key, batch] of placed) {
      const shape = models!.geometry(key)!;
      this.group.add(batch.build(shape.geometry, kit.convert(shape.material)));
    }
    if (!houses.length) {
      this.group.add(
        walls.build(SHAPES.BOX, kit.facade("#ffffff", 4, 3, 0.4)),
        flatRoofs.build(SHAPES.BOX, kit.track(new MeshLambertMaterial())),
        hipRoofs.build(SHAPES.PYRAMID, kit.track(new MeshLambertMaterial())),
      );
    }
    if (!trees.length) {
      this.group.add(
        trunks.build(SHAPES.POST, kit.track(new MeshLambertMaterial())),
        crowns.build(SHAPES.CROWN, kit.track(new MeshLambertMaterial({ flatShading: true }))),
      );
    }
  }

  /** Street lamps on the far pavement, left of the car, glowing at night. */
  private buildLamps(path: RoadPath) {
    const kit = this.kit;
    const posts = new Batch();
    const heads = new Batch();
    const pools = new Batch();
    const point = newRoadPoint();
    const ahead = newRoadPoint();
    const behind = newRoadPoint();
    const out = STREET / 2 + 0.8;
    for (let s = path.start + 8; s < pathEnd(path); s += LAMP_SPACING) {
      sampleRoad(path, s, point);
      // Not on a corner, where the pavement turns away.
      sampleRoad(path, s + 10, ahead);
      sampleRoad(path, s - 10, behind);
      if (Math.abs(ahead.heading - behind.heading) > 0.05) continue;
      const rx = Math.cos(point.heading);
      const rz = Math.sin(point.heading);
      const x = point.x - rx * out;
      const z = point.z - rz * out;
      posts.add(x, 0, z, 0.14, 3.2, 0.14, 0x2b3445);
      heads.add(x + rx * 0.5, 3.15, z + rz * 0.5, 0.9, 0.18, 0.4, 0xfff3d6, -point.heading);
      pools.add(x + rx * 1.2, 0.04, z + rz * 1.2, 7, 1, 7, 0xffffff);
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
    this.group.add(
      posts.build(SHAPES.POST, kit.track(new MeshLambertMaterial())),
      heads.build(SHAPES.BOX, kit.lit(0xfff3d6, 0xffd38a, 2.4)),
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
