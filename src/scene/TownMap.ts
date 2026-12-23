import {
  AdditiveBlending,
  Box2,
  BufferGeometry,
  Color,
  Box3,
  DynamicDrawUsage,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Frustum,
  Group,
  InstancedMesh,
  type Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  type Object3D,
  type PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  Shape,
  SkinnedMesh,
  Sphere,
  Vector2,
  Vector3,
} from "three";
import { cityBlocks, insideCity, nearCityJunction, overlapsCityStreet, shophouses } from "./cityBlocks";
import { disposeTree } from "./dispose";
import { waitingTrafficDistance } from "./drivePath";
import { FADE_START, KAYKIT_SCALE, Kit, MODEL_SCALE, PERSON_SCALE, SHAPES, buildLandmark, placeSign, type Landmark, type PlaceSign } from "./landmarks";
import type { TownModels } from "./townModels";
import { townActor } from "./townPeople";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import {
  BRIDGE_EAST,
  BRIDGE_WEST,
  CITY_FRAME,
  CITY_START,
  FERRY_BEAM,
  FERRY_CROSSING,
  FERRY_DOCKED,
  FERRY_LANES,
  FERRY_LENGTH,
  FERRY_RAMP,
  LANDING_SPAN,
  MAP_STOPS,
  ferryAt,
  type FerryState,
  NR3_START,
  PAVEMENT,
  RIVER_DEPTH,
  RIVER_FRAME,
  roadGrade,
  roadHeight,
  RIVER_EAST,
  RIVER_WEST,
  STREET,
  overRiver,
  seeded,
  zoneAt,
  RoadFrame,
} from "./townLayout";
import { distanceToRoad, nearestDistance, newRoadPoint, pathEnd, sampleRoad, type RoadPath } from "./roadPath";
import { radialGlow, routeTexture } from "./textures";
import { DiscGrid, shadeGround, tuftGeometry, tuftMaterial } from "./foliage";
import { lerp } from "./math";

/** Width of the route's dashed centre line. */
const LINE_WIDTH = 0.32;
/** One dash of the centre line covers this much road. */
const DASH_LENGTH = 4;
const LAMP_SPACING = 16;
/** Group nearby instances so the renderer can skip distant stretches of road. */
const BATCH_LENGTH = 64;
/**
 * Lanes, from the road's middle: oncoming traffic this far left, parked cars
 * by the left kerb. KayKit's cars are 1.7 wide, so they pass a parked car
 * with a gap, and the robot's car in the middle of the right lane with a wider one.
 */
const ONCOMING_LANE = 1.2;
const PARKED = STREET / 2 - 0.9;
/** A ferry's ramps: raised while it sails, and resting on the landing (radians up from level). */
const RAMP_RAISED = 1.15;
const RAMP_DOWN = 0.05;
/** Room round a landmark's bounds for its people's gestures (`cull`). */
const LANDMARK_MARGIN = 2;
/** A walker's bounding sphere: its middle's height, and its radius with room for a stride (`cull`). */
const WALKER_MIDDLE = 1;
const WALKER_RADIUS = 1.8;
/** How a mesh is drawn, which three.js builds into its material's shader (`separateMaterials`). */
const drawKind = (mesh: Mesh) =>
  mesh instanceof SkinnedMesh ? "skinned" : mesh instanceof InstancedMesh ? (mesh.instanceColor ? "tinted" : "instanced") : "plain";
/** Things that move: a model's instanced meshes, and where each copy is at a time. */
interface Movers {
  meshes: InstancedMesh[];
  place: ((time: number, out: Matrix4) => void)[];
}

/** A flat strip `width` wide along the path at height `y`, textured lengthwise by road distance. */
function ribbon(path: RoadPath, width: number, y: number, tile: number): BufferGeometry {
  // The path is sampled finely for driving. One point per world unit is
  // enough for the ribbon, even around the rounded corners.
  const stride = Math.max(1, Math.floor(1 / path.step));
  const last = path.x.length - 1;
  const n = Math.ceil(last / stride) + 1;
  const positions = new Float32Array(n * 6);
  const normals = new Float32Array(n * 6);
  const uvs = new Float32Array(n * 4);
  const index: number[] = [];
  const half = width / 2;
  for (let i = 0; i < n; i++) {
    const point = Math.min(i * stride, last);
    const heading = path.heading[point]!;
    // Unit vector to the right of the direction of travel.
    const rx = Math.cos(heading);
    const rz = Math.sin(heading);
    const x = path.x[point]!;
    const z = path.z[point]!;
    const s = path.start + point * path.step;
    const top = y + roadHeight(s);
    positions.set([x - rx * half, top, z - rz * half, x + rx * half, top, z + rz * half], i * 6);
    // Tilted up the bridge's ramps, along the direction of travel.
    const grade = roadGrade(s);
    const length = Math.hypot(grade, 1);
    const nx = (-grade * Math.sin(heading)) / length;
    const nz = (grade * Math.cos(heading)) / length;
    normals.set([nx, 1 / length, nz, nx, 1 / length, nz], i * 6);
    const v = s / tile;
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

/**
 * A box running east from `x0` to `x1` and from `z0` to `z1`, whose bottom and
 * top follow `bottom(x)` and `top(x)`: a piece of the bridge that rises with the road.
 */
function sweptBox(x0: number, x1: number, z0: number, z1: number, bottom: (x: number) => number, top: (x: number) => number): BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const index: number[] = [];
  /** Four corners, counter-clockwise seen from outside. */
  const quad = (corners: number[][], nx: number, ny: number, nz: number) => {
    const base = positions.length / 3;
    const length = Math.hypot(nx, ny, nz);
    for (const corner of corners) {
      positions.push(...corner);
      normals.push(nx / length, ny / length, nz / length);
    }
    index.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  const steps = Math.max(1, Math.ceil(x1 - x0));
  for (let i = 0; i < steps; i++) {
    const xa = x0 + ((x1 - x0) * i) / steps;
    const xb = x0 + ((x1 - x0) * (i + 1)) / steps;
    const [ta, tb, ba, bb] = [top(xa), top(xb), bottom(xa), bottom(xb)];
    const dx = xb - xa;
    quad([[xa, ta, z1], [xb, tb, z1], [xb, tb, z0], [xa, ta, z0]], -(tb - ta), dx, 0);
    quad([[xa, ba, z0], [xb, bb, z0], [xb, bb, z1], [xa, ba, z1]], bb - ba, -dx, 0);
    quad([[xa, ba, z1], [xb, bb, z1], [xb, tb, z1], [xa, ta, z1]], 0, 0, 1);
    quad([[xb, bb, z0], [xa, ba, z0], [xa, ta, z0], [xb, tb, z0]], 0, 0, -1);
  }
  quad([[x0, bottom(x0), z0], [x0, bottom(x0), z1], [x0, top(x0), z1], [x0, top(x0), z0]], -1, 0, 0);
  quad([[x1, bottom(x1), z1], [x1, bottom(x1), z0], [x1, top(x1), z0], [x1, top(x1), z1]], 1, 0, 0);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  geometry.setIndex(index);
  return geometry;
}

/**
 * Paving beside the road, in `frame`'s coordinates, from road distance `s0`
 * to `s1`: its near edge follows the road's left side, `edge` from the middle,
 * round any bend, and its far edge is straight, at `back` (negative: left).
 */
function apron(path: RoadPath, frame: RoadFrame, s0: number, s1: number, edge: number, back: number): BufferGeometry {
  const shape = new Shape();
  const point = newRoadPoint();
  const steps = Math.ceil(s1 - s0);
  // Drawn flat, then laid down: the shape's y is the distance left of the frame's road.
  for (let i = 0; i <= steps; i++) {
    sampleRoad(path, s0 + ((s1 - s0) * i) / steps, point);
    const { along, right } = frame.toLocal(point.x - Math.cos(point.heading) * edge, point.z - Math.sin(point.heading) * edge);
    if (i === 0) shape.moveTo(along, -back).lineTo(along, -right);
    else shape.lineTo(along, -right);
    if (i === steps) shape.lineTo(along, -back);
  }
  return new ExtrudeGeometry(shape, { depth: 0.07, bevelEnabled: false }).rotateX(-Math.PI / 2);
}

/** Where between `from` (level ground) and `to` (the bridge's top) the road reaches `height`. */
function solveRise(from: number, to: number, height: number): number {
  let low = from;
  let high = to;
  for (let i = 0; i < 40; i++) {
    const middle = (low + high) / 2;
    if (roadHeight(middle) < height) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

const tiltAxis = new Vector3();
const tilt = new Quaternion();
const yAxis = new Vector3(0, 1, 0);

/**
 * Turns something on the road at road distance `s`, facing along `heading`
 * (the road's direction), to sit on its surface: level, or tilted up the
 * bridge's ramps.
 */
export function onRoadSurface(heading: number, s: number, out: Quaternion): Quaternion {
  out.setFromAxisAngle(yAxis, -heading);
  const grade = roadGrade(s);
  if (grade === 0) return out;
  // Tilt about the road's right-hand side, raising its direction of travel.
  tiltAxis.set(Math.cos(heading), 0, Math.sin(heading));
  return out.premultiply(tilt.setFromAxisAngle(tiltAxis, Math.atan(grade)));
}

/** Instanced boxes (or other unit shapes) collected first, then built in one mesh. */
class Batch {
  private readonly chunks = new Map<number, { matrices: Matrix4[]; colors: Color[] }>();
  private readonly position = new Vector3();
  private readonly rotation = new Quaternion();
  private readonly scale = new Vector3();
  private readonly up = new Vector3(0, 1, 0);

  /** `chunk`: how much road one instanced mesh covers; Infinity builds a single mesh. */
  constructor(private readonly chunk = BATCH_LENGTH) {}

  /** A unit shape scaled to (w, h, d), its base at y (centred shapes are lifted by h / 2). */
  add(x: number, y: number, z: number, w: number, h: number, d: number, color: Color | number, turn = 0, centred = true) {
    const index = Number.isFinite(this.chunk) ? Math.floor(x / this.chunk) : 0;
    let chunk = this.chunks.get(index);
    if (!chunk) this.chunks.set(index, (chunk = { matrices: [], colors: [] }));
    this.position.set(x, centred ? y + h / 2 : y, z);
    this.rotation.setFromAxisAngle(this.up, turn);
    this.scale.set(w, h, d);
    chunk.matrices.push(new Matrix4().compose(this.position, this.rotation, this.scale));
    chunk.colors.push(color instanceof Color ? color : new Color(color));
  }

  addTo(group: Group, geometry: BufferGeometry, material: MeshLambertMaterial | MeshBasicMaterial) {
    for (const { matrices, colors } of this.chunks.values()) {
      const mesh = new InstancedMesh(geometry, material, matrices.length);
      matrices.forEach((matrix, i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, colors[i]!);
      });
      mesh.computeBoundingSphere();
      group.add(mesh);
    }
  }
}

interface Footprint {
  x: number;
  z: number;
  radius: number;
}

/** A rice field's plot: its centre, half width and depth, turn, and the box round it in the world. */
interface FieldPlot {
  x: number;
  z: number;
  hw: number;
  hd: number;
  turn: number;
  box: Box2;
}

/**
 * The experience map: one road from Angk Ta Saom's market along National
 * Road 3, through Phnom Penh, over the Tonle Sap to CADT and on to town
 * (`townLayout.ts`), with its centre line marked, a landmark at home and at each
 * experience stop on the far side, street lamps, and fields, buildings and
 * trees along both sides (low ones on the camera's side). `setNight` lights
 * the windows and lamps.
 */
export class TownMap {
  readonly group = new Group();

  private readonly kit: Kit;
  private readonly landmarks: Landmark[] = [];
  /** Each landmark's bounds in the map's own frame (`cull`). */
  private readonly landmarkBounds: Sphere[] = [];
  /** What the camera sees, in the map's own frame; null until the first `cull`. */
  private view: Frustum | null = null;
  private readonly viewMatrix = new Matrix4();
  /** Road distance of each landmark, home first. */
  private readonly distances: number[] = [];
  private presence = 1;
  private night = 0;
  /** Depth-only copies of the map's meshes, drawn while it fades (`buildDepthPass`). */
  private readonly depthPass: { copy: Mesh; mesh: Mesh }[] = [];
  private fading = false;
  /** Oncoming cars, moved by `update`. */
  private readonly movers: Movers[] = [];
  private trafficSample: number | undefined;
  private readonly walkers: Group[] = [];
  private updateWalkers: (time: number, distance: number) => void = () => undefined;
  private readonly scratch = new Matrix4();
  /** Car ferries crossing the river, moved by `update`: each one's hull and its two ramps (west, east). */
  private readonly ferries: { group: Group; ramps: [Group, Group]; phase: number }[] = [];
  private readonly ferry: FerryState = { x: 0, west: 0, east: 0 };
  /** The river's frame (`RIVER_FRAME`): the water, the bridge and the ferries. */
  private riverGroup = new Group();
  private citySign: PlaceSign | null = null;
  /** Signs whose names never change, repainted only once the fonts load. */
  private readonly fixedSigns: PlaceSign[] = [];
  private places = { home: "", city: "" };

  private constructor(models?: TownModels) {
    this.kit = new Kit(models);
  }

  /**
   * Builds the map in steps, waiting for `breathe` between them: the page is
   * already in use by then, and one long build would freeze it. Without
   * `models` the town is built from plain shapes.
   */
  static async create(
    path: RoadPath,
    fonts: { sans: string; mono: string },
    models: TownModels | undefined,
    breathe: () => Promise<void>,
  ): Promise<TownMap> {
    const map = new TownMap(models);
    try {
      await map.build(path, fonts, breathe);
      return map;
    } catch (error) {
      map.dispose();
      throw error;
    }
  }

  private async build(path: RoadPath, fonts: { sans: string; mono: string }, breathe: () => Promise<void>) {
    const kit = this.kit;
    const point = newRoadPoint();

    this.buildGround(path);

    // Landmarks behind the pavement at their stops, facing the road.
    const taken: Footprint[] = [];
    const edge = STREET / 2 + PAVEMENT;
    for (const stop of MAP_STOPS) {
      await breathe();
      const s = stop.s;
      this.distances.push(s);
      sampleRoad(path, s, point);
      const rx = Math.cos(point.heading) * stop.side;
      const rz = Math.sin(point.heading) * stop.side;
      const landmark = buildLandmark(stop.kind, kit, fonts);
      landmark.group.position.set(point.x + rx * edge, 0.01, point.z + rz * edge);
      landmark.group.rotation.y = Math.atan2(-rx, -rz);
      this.group.add(landmark.group);
      this.landmarks.push(landmark);
      // The rigged people's bounds are read from their joints.
      landmark.group.updateMatrixWorld(true);
      const bounds = new Box3().setFromObject(landmark.group).getBoundingSphere(new Sphere());
      bounds.radius += LANDMARK_MARGIN;
      this.landmarkBounds.push(bounds);
      taken.push({
        x: point.x + rx * (edge + landmark.depth / 2),
        z: point.z + rz * (edge + landmark.depth / 2),
        radius: 16,
      });
    }

    await breathe();
    this.buildMarket(path, taken, fonts.sans);
    await breathe();
    this.buildTown(path, taken, fonts.sans);
    await breathe();
    this.buildLamps(path);
    this.buildMovers(path);
    await breathe();
    this.updateWalkers = this.buildWalkers(path);
    this.buildFerries();
    await breathe();
    this.separateMaterials();
    this.buildDepthPass();
    this.applyPools();
    this.update(0, 0, true, 0);
  }

  /**
   * Gives each kind of mesh (plain, instanced, rigged) its own copy of a
   * material they share: drawing one after the other with the same material
   * made three.js look its shader up again each time, many times a frame.
   */
  private separateMaterials() {
    const twins = new Map<Material, Map<string, Material>>();
    this.group.traverse((node) => {
      if (!(node instanceof Mesh) || Array.isArray(node.material)) return;
      const material: Material = node.material;
      const kind = drawKind(node);
      let kinds = twins.get(material);
      if (!kinds) twins.set(material, (kinds = new Map([[kind, material]])));
      let own = kinds.get(kind);
      if (!own) kinds.set(kind, (own = this.kit.twin(material)));
      node.material = own;
    });
  }

  /**
   * While the map fades in, every material is see-through, and three.js
   * sorts see-through meshes by their centres, an order that changes as the
   * camera moves: a half-faded house showed the grass through it on one frame
   * and the page on the next. So, while it fades, a depth-only copy of every
   * mesh is drawn first (after the horizon haze, `renderOrder` -10 in
   * Stage, before the map's own, 0), and only the front-most
   * surface of the map gets coloured: it fades as one picture. The far end,
   * which fades out with distance over the horizon haze, is left out of it.
   */
  private buildDepthPass() {
    const depthOnly = () => {
      const material = new MeshBasicMaterial({
        colorWrite: false,
        // Drawn with the see-through meshes, so it can come after the haze.
        transparent: true,
        // A hair behind, so the coloured pass always passes its own depth.
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
      });
      material.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <fog_fragment>",
          `#ifdef USE_FOG
            if (vFogDepth > ${FADE_START.toFixed(1)}) discard;
          #endif`,
        );
      };
      return material;
    };
    // One per kind of mesh, as in `separateMaterials`.
    const depth = { plain: depthOnly(), instanced: depthOnly(), skinned: depthOnly() };

    const meshes: Mesh[] = [];
    this.group.traverse((node) => {
      if (!(node instanceof Mesh)) return;
      const materials: Material[] = Array.isArray(node.material) ? node.material : [node.material];
      // Glow pools draw no depth; the dashed line's gaps would hide the road.
      if (materials.some((m) => !m.depthWrite || m.alphaTest > 0)) return;
      meshes.push(node);
    });
    for (const mesh of meshes) {
      let copy: Mesh;
      if (mesh instanceof InstancedMesh) {
        const instanced = new InstancedMesh(mesh.geometry, depth.instanced, 0);
        instanced.count = mesh.count;
        instanced.instanceMatrix = mesh.instanceMatrix;
        instanced.boundingSphere = mesh.boundingSphere;
        instanced.frustumCulled = mesh.frustumCulled;
        copy = instanced;
      } else if (mesh instanceof SkinnedMesh) {
        const skinned = new SkinnedMesh(mesh.geometry, depth.skinned);
        skinned.bind(mesh.skeleton, mesh.bindMatrix);
        skinned.frustumCulled = false;
        copy = skinned;
      } else {
        copy = new Mesh(mesh.geometry, depth.plain);
      }
      copy.renderOrder = -5;
      // Attached only while the map fades (`setPresence`): kept on, they were
      // half the map's nodes, walked every frame for nothing.
      this.depthPass.push({ copy, mesh });
    }
  }

  /** A group whose children are placed in `frame`'s local coordinates (road distance, offset right). */
  private framed(frame: RoadFrame) {
    const group = new Group();
    const { x, z } = frame.origin;
    group.position.set(x, 0, z);
    group.rotation.y = frame.turn;
    this.group.add(group);
    return group;
  }

  /** Grass all round, the road with its pavements, and its dashed centre line. */
  private buildGround(path: RoadPath) {
    const kit = this.kit;
    // The river's frame holds the grass, in two parts with the river between
    // them, reaching past every end of the road.
    const river = this.framed(RIVER_FRAME);
    let reach = 0;
    for (let i = 0; i < path.x.length; i += 40) {
      const { along, right } = RIVER_FRAME.toLocal(path.x[i]!, path.z[i]!);
      reach = Math.max(reach, Math.abs(along - RIVER_FRAME.s0), Math.abs(right));
    }
    reach += 400;
    const north = -reach;
    const south = reach;
    const middle = RIVER_FRAME.s0;
    const lawn = kit.looks.ground === "flat"
      ? kit.solid(0x6f9a4f)
      : shadeGround(kit.track(new MeshLambertMaterial({ color: 0x6f9a4f })), "grass");
    for (const [from, to] of [[middle - reach, RIVER_WEST], [RIVER_EAST, middle + reach]] as const) {
      const width = to - from;
      const grass = new Mesh(
        new PlaneGeometry(width, south - north, Math.max(1, Math.round(width / 50)), Math.round((south - north) / 50)).rotateX(-Math.PI / 2),
        lawn,
      );
      grass.position.set((from + to) / 2, -0.1, (north + south) / 2);
      river.add(grass);
    }
    this.buildRiver(river, north, south);
    const pavement = new Mesh(ribbon(path, STREET + 2 * PAVEMENT, 0, 1), kit.solid(0xcfc9bd));
    const road = new Mesh(ribbon(path, STREET, 0.01, 1), kit.solid(0x50555e));
    const line = new Mesh(
      ribbon(path, LINE_WIDTH, 0.02, DASH_LENGTH),
      // Paint, lit like the road (it dims at night).
      kit.track(new MeshLambertMaterial({ map: routeTexture(), alphaTest: 0.5, color: 0xf4f3ee })),
    );
    this.group.add(pavement, road, line);
    const city = new Batch();
    cityBlocks((x, y, z, w, h, d, color) => city.add(x, y, z, w, h, d, color));
    city.addTo(this.framed(CITY_FRAME), SHAPES.BOX, kit.track(new MeshLambertMaterial()));
  }

  /**
   * The Tonle Sap, which the road crosses leaving the city: deep teal water
   * below stone embankments, running the map's whole depth (`north` to
   * `south`), a ferry landing on each bank for each ferry lane, and a high
   * concrete girder bridge with cream railings, like the Chroy Changvar
   * bridge: earth ramps that become viaducts on columns, then the main spans
   * on hammerhead piers standing in the water. The road and its pavements run
   * over the deck. Built in the river's frame (`group`): x is road distance
   * along the bridge, the road runs along z = 0.
   */
  private buildRiver(group: Group, north: number, south: number) {
    const boxes = new Batch();
    const random = seeded(91);
    const width = RIVER_EAST - RIVER_WEST;
    const middle = (RIVER_WEST + RIVER_EAST) / 2;
    const roadZ = 0;
    const water = -RIVER_DEPTH;
    const concrete = 0xb3ada2;
    const shade = 0x8d877c;
    const cream = 0xe9e4d8;

    boxes.add(middle, water - 0.05, (north + south) / 2, width + 1, 0.05, south - north, 0x3f7382);
    // Lighter streaks of current, drifting downstream.
    for (let i = 0; i < 28; i++) {
      const z = roadZ - 80 + random() * 130;
      if (Math.abs(z - roadZ) < 8) continue;
      const x = RIVER_WEST + 2 + random() * (width - 4);
      boxes.add(x, water, z, 0.2 + random() * 0.25, 0.04, 3 + random() * 6, 0x6f9eaa);
    }
    // Stone embankments, their kerbs a little above the grass.
    for (const side of [-1, 1]) {
      const x = side < 0 ? RIVER_WEST - 0.4 : RIVER_EAST + 0.4;
      boxes.add(x, water - 0.1, (north + south) / 2, 0.8, RIVER_DEPTH + 0.02, south - north, 0x8f8a7f);
      boxes.add(x + side * -0.1, -0.12, (north + south) / 2, 1.04, 0.09, south - north, 0xc9c3b6);
    }

    // The road climbs on earth ramps between retaining walls until it is
    // high enough to stand on columns, crosses on a level concrete deck over
    // the water, and comes down the same way. The deck has a darker fascia
    // along each side and girders under it. Each piece follows the road's
    // height (`roadHeight`), swept along the bridge.
    const sweeps = new Map<number, BufferGeometry[]>();
    const sweep = (color: number, x0: number, x1: number, z: number, depth: number, bottom: (x: number) => number, top: (x: number) => number) => {
      const list = sweeps.get(color) ?? [];
      list.push(sweptBox(x0, x1, z - depth / 2, z + depth / 2, bottom, top));
      sweeps.set(color, list);
    };
    const h = roadHeight;
    const deckWidth = STREET + 2 * PAVEMENT + 0.8;
    const ground = () => -0.1;
    const slab = 1;
    // Where the ramps are high enough to leave open underneath.
    const fillHeight = 2.2;
    const fillWest = solveRise(BRIDGE_WEST, RIVER_WEST, fillHeight);
    const fillEast = solveRise(BRIDGE_EAST, RIVER_EAST, fillHeight);
    sweep(concrete, BRIDGE_WEST, fillWest, roadZ, deckWidth, ground, (x) => h(x) - 0.02);
    sweep(concrete, fillEast, BRIDGE_EAST, roadZ, deckWidth, ground, (x) => h(x) - 0.02);
    sweep(concrete, fillWest, fillEast, roadZ, deckWidth, (x) => h(x) - slab, (x) => h(x) - 0.02);
    for (const side of [-1, 1]) {
      sweep(shade, fillWest, fillEast, roadZ + side * (deckWidth / 2 + 0.03), 0.06, (x) => h(x) - 0.75, (x) => h(x) - 0.28);
      sweep(shade, fillWest, fillEast, roadZ + side * 3.2, 1.3, (x) => h(x) - slab - 0.7, (x) => h(x) - slab + 0.02);
    }
    // Twin columns under the viaducts, a cap beam across their tops.
    for (const [from, to] of [[fillWest, RIVER_WEST], [RIVER_EAST, fillEast]] as const) {
      const spans = Math.max(1, Math.round(Math.abs(to - from) / 8));
      for (let i = 1; i <= spans; i++) {
        const x = from + ((to - from) * (i - 0.35)) / spans;
        const cap = h(x) - slab - 0.7;
        for (const side of [-1, 1]) boxes.add(x, -0.1, roadZ + side * 3.2, 0.9, cap + 0.1, 0.9, concrete);
        boxes.add(x, cap - 0.5, roadZ, 1.2, 0.5, deckWidth - 1, shade);
      }
    }
    // Hammerhead piers in the water, and the bank seats at either end.
    const piers = 3;
    for (let i = 0; i <= piers + 1; i++) {
      const x = RIVER_WEST + (width * i) / (piers + 1);
      const cap = h(x) - slab - 0.7;
      const inWater = i > 0 && i <= piers;
      const foot = inWater ? water - 0.1 : -0.1;
      boxes.add(x, foot, roadZ, inWater ? 1.8 : 2.4, cap - 1 - foot, inWater ? 4.2 : deckWidth, concrete);
      boxes.add(x, cap - 1, roadZ, inWater ? 2.2 : 2.6, 1, deckWidth + 0.4, shade);
      if (inWater) boxes.add(x, water - 0.1, roadZ, 3, 0.5, 5.4, 0x8f8a7f);
    }

    // Ferry landings: a link span from each bank down to the water, where the ferries' ramps come down.
    for (const lane of FERRY_LANES) {
      for (const side of [-1, 1]) {
        const bank = side < 0 ? RIVER_WEST : RIVER_EAST;
        const tip = bank - side * LANDING_SPAN;
        const [x0, x1] = side < 0 ? [bank, tip] : [tip, bank];
        const top = (x: number) => lerp(-0.08, water + 0.62, Math.abs(x - bank) / LANDING_SPAN);
        sweep(shade, x0, x1, roadZ + lane, 6.2, (x) => top(x) - 0.3, top);
        for (const edge of [-1, 1]) {
          sweep(cream, x0, x1, roadZ + lane + edge * 3.05, 0.12, top, (x) => top(x) + 0.7);
          boxes.add(bank + side * 0.6, -0.1, roadZ + lane + edge * 3.9, 0.5, 1.1, 0.5, 0xd8d1c2);
        }
        // A pontoon under the span's end.
        boxes.add(tip - side * 0.4, water - 0.35, roadZ + lane, 1.8, 0.75, 7, 0x4a4f57);
      }
    }

    // Railings on both sides (low enough on the camera's side to keep the car in view), pillars at the ends.
    const rail = STREET / 2 + PAVEMENT + 0.15;
    const from = BRIDGE_WEST + 4;
    const to = BRIDGE_EAST - 4;
    for (const side of [-1, 1]) {
      const z = roadZ + side * rail;
      for (let x = from + 0.8; x < to - 0.5; x += 1.6) boxes.add(x, h(x) - 0.05, z, 0.14, 0.95, 0.14, cream);
      sweep(cream, from, to, z, 0.18, (x) => h(x) + 0.84, (x) => h(x) + 0.96);
      sweep(cream, from, to, z, 0.08, (x) => h(x) + 0.42, (x) => h(x) + 0.48);
      for (const x of [from, to]) {
        boxes.add(x, h(x) - 0.05, z, 0.6, 1.3, 0.6, 0xd8d1c2);
        boxes.add(x, h(x) + 1.25, z, 0.75, 0.12, 0.75, cream);
      }
    }
    for (const [color, list] of sweeps) {
      group.add(new Mesh(mergeGeometries(list), this.kit.solid(color)));
      for (const geometry of list) geometry.dispose();
    }

    boxes.addTo(group, SHAPES.BOX, this.kit.track(new MeshLambertMaterial()));
    this.riverGroup = group;
  }

  /**
   * Angk Ta Saom, round home: the lane runs east along z = 0 (world and lane
   * coordinates are the same), lined with shophouses, tall on the far side
   * and single-storey on the camera's side; the market hall just past home
   * under its zinc roof, with tarp-covered stalls and motos parked nose to
   * the kerb; and a fuel station where the lane meets National Road 3.
   */
  private buildMarket(path: RoadPath, taken: Footprint[], signFont: string) {
    const kit = this.kit;
    const random = seeded(808);
    const boxes = new Batch();
    const roofs = new Batch();
    const pick = <T,>(list: readonly T[]) => list[Math.floor(random() * list.length)]!;
    const box = (x: number, y: number, z: number, w: number, h: number, d: number, color: number) =>
      boxes.add(x, y, z, w, h, d, color);
    const mirrored = (x: number, y: number, z: number, w: number, h: number, d: number, color: number) =>
      boxes.add(x, y, -z, w, h, d, color);
    const claimRow = (from: number, to: number, z: number) => {
      for (let x = from + 2; x < to; x += 4) taken.push({ x, z, radius: 4.5 });
    };
    const edge = STREET / 2 + PAVEMENT;
    const PAVING = 0xc9c2b4;

    // Shophouses: west of home and past the market on the far side, a
    // single-storey row on the camera's side, low enough to see the car over.
    for (const [from, to] of [[-96, -10], [42, 50]] as const) {
      box((from + to) / 2, -0.01, -6.8, to - from, 0.07, 2.1, PAVING);
      shophouses(box, random, from, to, -7.8, 2);
      claimRow(from, to, -11.8);
    }
    box(-26, -0.01, 7.6, 140, 0.07, 3.7, PAVING);
    shophouses(mirrored, random, -96, 40, -9.4, 0);
    claimRow(-96, 40, 13.4);

    // The market hall: a concrete floor and columns under a wide zinc roof
    // with a raised ridge, stalls in rows inside.
    const hall = { x: 27, z: -16.8, w: 26, d: 16 };
    box(hall.x, -0.01, -7.2, hall.w + 2, 0.07, 2.8, PAVING);
    box(hall.x, 0, hall.z, hall.w, 0.14, hall.d, 0xbdb6a8);
    for (let i = 0; i <= 6; i++) {
      for (const z of [hall.z + hall.d / 2 - 0.4, hall.z, hall.z - hall.d / 2 + 0.4]) {
        box(hall.x - hall.w / 2 + 0.4 + (i * (hall.w - 0.8)) / 6, 0, z, 0.36, 4.3, 0.36, 0xe6e0d4);
      }
    }
    box(hall.x, 4.2, hall.z, hall.w + 1, 0.3, hall.d + 1, 0x8d969b);
    roofs.add(hall.x, 4.45, hall.z, hall.w + 2.4, 2.2, hall.d + 2.4, 0xa3acb1, 0, false);
    roofs.add(hall.x, 6.1, hall.z, 9, 1.4, 5, 0x939ca1, 0, false);
    const goods = [0xe8743b, 0x6fb24a, 0xf2c14e, 0xd8434b, 0x9b6fd6, 0xf4f1e8];
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 6; i++) {
        const x = hall.x - hall.w / 2 + 3 + i * 4;
        const z = hall.z + 5 - row * 5;
        box(x, 0.14, z, 2.6, 0.8, 1.3, 0x8b6a4a);
        for (let k = 0; k < 3; k++) box(x - 0.85 + k * 0.85, 0.94, z, 0.7, 0.22, 1, pick(goods));
      }
    }
    // Stalls out front under tarps, on the apron and the pavement's back edge.
    const tarps = [0x2f6fb5, 0xd8434b, 0x2e9a5b, 0xf0a33a, 0x3fb6b2];
    for (let x = hall.x - hall.w / 2 + 1.6; x < hall.x + hall.w / 2; x += 3.1) {
      if (Math.abs(x - hall.x) < 3.6) continue; // the entrance, under the sign
      taken.push({ x, z: -7.4, radius: 1.4 });
      box(x, 0, -7.4, 2.2, 0.85, 1.1, 0x8b6a4a);
      for (let k = 0; k < 2; k++) box(x - 0.5 + k, 0.85, -7.4, 0.8, 0.25, 0.8, pick(goods));
      for (const dx of [-1.25, 1.25]) box(x + dx, 0, -6.6, 0.07, 2.35, 0.07, 0x4a3a2a);
      box(x, 2.35, -7.5, 2.8, 0.06, 2.6, pick(tarps));
    }
    const sign = placeSign(kit, this.group, "market", signFont, hall.x, -7.9);
    sign.group.scale.setScalar(1.45);
    this.fixedSigns.push(sign);
    taken.push({ x: hall.x, z: hall.z, radius: 15 });

    // Motos parked nose to the kerb on both pavements, with a remork or two.
    const moto = (x: number, z: number, facing: 1 | -1) => {
      const color = pick([0x1d2a3a, 0xc9302c, 0x2d5fa8, 0xe9e6df, 0x3a3a3a]);
      for (const dz of [-0.62, 0.62]) box(x, 0, z + dz, 0.12, 0.56, 0.56, 0x1b1b1b);
      box(x, 0.28, z, 0.36, 0.42, 1.15, color);
      box(x, 0.7, z + 0.15 * facing, 0.34, 0.12, 0.66, 0x2a2a2a);
      box(x, 0.68, z - 0.52 * facing, 0.3, 0.3, 0.22, color);
      box(x, 0.98, z - 0.55 * facing, 0.72, 0.05, 0.05, 0x2a2a2a);
    };
    const remorks = [hall.x - 7, hall.x + 4];
    for (const side of [-1, 1] as const) {
      const z = side * (STREET / 2 + PAVEMENT / 2);
      for (let x = -94; x < 46; x += 1 + random() * 0.6) {
        if (Math.abs(x) < 5 || (side < 0 && x > 9 && x < 12.5) || random() < 0.45) continue;
        if (side > 0 && remorks.some((r) => Math.abs(r - x) < 1.4)) continue;
        // Clear of the lamp posts on the far pavement (`buildLamps`).
        const lamp = path.start + 8 + LAMP_SPACING * Math.round((x - path.start - 8) / LAMP_SPACING);
        if (side < 0 && Math.abs(x - lamp) < 0.8) continue;
        // Nose to the kerb: the front faces the road.
        moto(x, z, side === -1 ? -1 : 1);
      }
    }
    // Remorks (moto taxis with a covered cart) waiting on the near apron, facing the road.
    for (const x of remorks) {
      taken.push({ x, z: edge + 1.7, radius: 2 });
      moto(x, edge + 0.9, 1);
      const cart = edge + 2.55;
      box(x, 0.35, cart, 1.5, 0.75, 1.7, 0x4c6b8a);
      for (const dx of [-0.8, 0.8]) box(x + dx, 0, cart, 0.12, 0.6, 0.6, 0x1b1b1b);
      for (const dx of [-0.68, 0.68]) for (const dz of [-0.75, 0.75]) box(x + dx, 1.1, cart + dz, 0.06, 0.9, 0.06, 0x2a2a2a);
      box(x, 2, cart, 1.6, 0.08, 1.9, 0x2e6f5e);
    }

    // A fuel station on National Road 3's far side, just past the junction.
    const at = NR3_START + 32;
    const frame = new RoadFrame(at);
    const station = new Batch(Infinity);
    const lit = new Batch(Infinity);
    const cz = -edge - 7;
    for (const dx of [-3.4, 3.4]) for (const dz of [-2.2, 2.2]) station.add(at + dx, 0, cz + dz, 0.4, 4.4, 0.4, 0xf2f0ea);
    station.add(at, 4.4, cz, 10, 0.5, 7, 0xf2f0ea);
    lit.add(at, 4.35, cz, 10.1, 0.22, 7.1, 0xd8434b);
    for (const dx of [-2, 2]) {
      station.add(at + dx, 0, cz, 0.7, 0.2, 2.2, 0xbdb6a8);
      station.add(at + dx, 0.2, cz, 0.55, 1.45, 0.9, 0xf2f0ea);
      station.add(at + dx, 1.1, cz + 0.46, 0.4, 0.32, 0.04, 0x2b3a4a);
    }
    station.add(at + 9, 0, cz - 3, 6, 3.1, 5, 0xe9e4d8);
    lit.add(at + 9, 2, cz - 0.45, 5.4, 0.9, 0.12, 0x9fc6e0);
    station.add(at + 9, 3.1, cz - 3, 6.4, 0.25, 5.4, 0xd8434b);
    const group = this.framed(frame);
    // The forecourt runs up to the pavement, which bends towards it here.
    const forecourt = new Mesh(apron(path, frame, at - 9, at + 12.6, edge, cz - 6), kit.solid(PAVING));
    forecourt.position.y = -0.01;
    group.add(forecourt);
    station.addTo(group, SHAPES.BOX, kit.track(new MeshLambertMaterial()));
    lit.addTo(group, SHAPES.BOX, kit.lit(0xffffff, 0xfff3d6, 1.4));
    const { x: fx, z: fz } = frame.toWorld(at + 3, cz - 1);
    taken.push({ x: fx, z: fz, radius: 12 });

    boxes.addTo(this.group, SHAPES.BOX, kit.track(new MeshLambertMaterial()));
    roofs.addTo(this.group, SHAPES.PYRAMID, kit.track(new MeshLambertMaterial()));
  }

  /**
   * The roadside, zone by zone (`zoneAt`): rice fields and sugar palms in the
   * country, rows of buildings and parked cars in the city, trees and a few
   * buildings in the outskirts and the town. The camera looks from the south,
   * so on that side everything stays under its line of sight to the car:
   * the further from the road, the taller it may be.
   */
  private buildTown(path: RoadPath, taken: Footprint[], signFont: string) {
    const kit = this.kit;
    const random = kit.random;
    const models = kit.models;
    const point = newRoadPoint();
    const edge = STREET / 2 + PAVEMENT;
    /** Instances per model key, built as one instanced mesh per material at the end. */
    const placed = new Map<string, Batch>();
    const fields = new Batch();
    const fieldPlots: FieldPlot[] = [];
    const landmarkPlots = taken.map(({ x, z, radius }) => ({ center: new Vector2(x, z), radius }));
    const walls = new Batch();
    const roofs = new Batch();

    /** Claims a round plot if it is clear of the road and of everything placed so far. */
    const claim = (x: number, z: number, radius: number) => {
      if (distanceToRoad(path, x, z) < edge + radius + 0.5) return false;
      if (overRiver(x, z, radius)) return false;
      if (insideCity(x, z, radius)) return false;
      if (taken.some((t) => Math.hypot(t.x - x, t.z - z) < t.radius + radius)) return false;
      taken.push({ x, z, radius });
      return true;
    };
    /**
     * How tall something at (x, z) may be: unlimited behind the road, but on
     * the camera's side (right of the nearest stretch of road, which round a
     * corner may be another stretch than the one it was placed from) only as
     * tall as the sight line to the car allows.
     */
    const nearest = newRoadPoint();
    const headroom = (x: number, z: number) => {
      sampleRoad(path, nearestDistance(path, x, z), nearest);
      const dx = x - nearest.x;
      const dz = z - nearest.z;
      const away = Math.hypot(dx, dz);
      const right = dx * Math.cos(nearest.heading) + dz * Math.sin(nearest.heading);
      // The camera looks down at least 30° (a rise of 0.58 a unit) at the car,
      // 2 right of the middle (`driveCamera.ts`); a little under that.
      return right > -0.3 * away ? Math.max(0, 0.5 + (away - 2) * 0.55) : Infinity;
    };
    const has = (key: string) => Boolean(models?.parts(key).length);
    /** Trees of the chosen look (`foliage.ts`), keyed "look-tree-<n>", or null for the packed models. */
    const built = kit.trees();
    const builtTree = (key: string) => (key.startsWith("look-tree-") ? built?.[Number(key.slice(10))] : undefined);
    const size = (key: string, scale: number) => {
      const s = builtTree(key)?.size ?? models!.size(key);
      return { w: s.w * scale, h: s.h * scale, d: s.d * scale };
    };
    const tints = [0xffffff, 0xf2f7e6, 0xe6efd8, 0xfff4da, 0xdfead6].map((c) => new Color(c));
    const tint = seeded(5);
    const placeModel = (key: string, x: number, z: number, turn: number, scale: number) => {
      let batch = placed.get(key);
      if (!batch) placed.set(key, (batch = new Batch()));
      const color = builtTree(key) ? tints[Math.floor(tint() * tints.length)]! : 0xffffff;
      batch.add(x, 0, z, scale, scale, scale, color, turn, false);
    };

    const buildings = models?.keys("kk-building-").filter(has) ?? [];
    const lowBuildings = buildings.filter((key) => size(key, KAYKIT_SCALE).h < 7.5);
    const cars = models?.keys("kk-car-").filter(has) ?? [];
    const trees = built ? built.map((_, i) => `look-tree-${i}`) : ["tree-large", "tree-small"].filter(has);
    const walkers = models?.keys("stand-").filter(has) ?? [];
    const streetProps = ["kk-bench", "kk-bush", "kk-firehydrant", "kk-trash", "kk-bush"].filter(has);

    /** Something small on the pavement or the verge, `out` from the road's middle, facing the road. */
    const prop = (keys: string[], scale: number, px: number, pz: number, rx: number, rz: number, out: number, along: number) => {
      if (!keys.length) return;
      const key = kit.pick(keys);
      const x = px + rx * out + Math.sin(point.heading) * along;
      const z = pz + rz * out - Math.cos(point.heading) * along;
      if (overlapsCityStreet(x, z, 0.8) || overRiver(x, z, 0.8)) return;
      if (size(key, scale).h > headroom(x, z)) return;
      if (taken.some((t) => Math.hypot(t.x - x, t.z - z) < t.radius + 0.8)) return;
      taken.push({ x, z, radius: 0.8 });
      placeModel(key, x, z, Math.atan2(-rx, -rz) + (random() - 0.5) * 0.6, scale);
    };
    const palms = ["palm-tall", "palm", "palm-bend"].filter(has);

    /** A building facing the road, `back` behind the pavement, if it fits under the sight line. */
    const building = (keys: string[], px: number, pz: number, rx: number, rz: number, back: number) => {
      if (!keys.length) return;
      const key = kit.pick(keys);
      const s = size(key, KAYKIT_SCALE);
      const out = edge + back + s.d / 2;
      const x = px + rx * out;
      const z = pz + rz * out;
      if (s.h > headroom(px + rx * (out - s.d / 2), pz + rz * (out - s.d / 2))) return;
      if (claim(x, z, Math.max(s.w, s.d) / 2)) placeModel(key, x, z, Math.atan2(-rx, -rz), KAYKIT_SCALE);
    };
    /** A small house with a hipped roof, from plain shapes (the country's farmhouses). */
    const farmhouse = (px: number, pz: number, rx: number, rz: number, back: number) => {
      const w = 5 + random() * 2.5;
      const d = 4.5 + random() * 2;
      const h = 2.4 + random() * 0.8;
      const out = edge + back + d / 2;
      const x = px + rx * out;
      const z = pz + rz * out;
      if (h + 2 > headroom(px + rx * (out - d / 2), pz + rz * (out - d / 2))) return;
      if (!claim(x, z, Math.hypot(w, d) / 2)) return;
      const turn = Math.atan2(-rx, -rz);
      walls.add(x, 0, z, w, h, d, kit.pick([0xb07a4e, 0x9b6a43, 0xe9dcc8, 0xc9b79a]), turn);
      roofs.add(x, h, z, w + 0.8, 1.8 + random() * 0.6, d + 0.8, kit.pick([0xa8452f, 0x8a8f99, 0xb5603f]), turn, false);
    };
    /** A tree or palm somewhere behind the road, if it fits. */
    const plant = (kinds: string[], px: number, pz: number, rx: number, rz: number, back: number, along: number) => {
      const out = edge + back;
      const grow = 0.8 + random() * 0.5;
      const key = kinds.length ? kit.pick(kinds) : "";
      const scale = (builtTree(key) ? 1.15 : MODEL_SCALE) * grow;
      const { w, h, d } = key ? size(key, scale) : { w: 1.6, h: 4, d: 1.6 };
      const x = px + rx * out + Math.sin(point.heading) * along;
      const z = pz + rz * out - Math.cos(point.heading) * along;
      if (h > headroom(x, z)) return;
      if (!claim(x, z, Math.max(1.4, Math.hypot(w, d) / 2))) return;
      if (key) placeModel(key, x, z, random() * 6, scale);
      else walls.add(x, 0, z, 1.6, 4, 1.6, 0x4f8c45);
    };
    /** A rice field: a flat green plot with its earth bank round it. */
    const field = (px: number, pz: number, rx: number, rz: number, back: number, along: number) => {
      const w = 14 + random() * 8;
      const d = 10 + random() * 8;
      const out = edge + back + d / 2;
      const x = px + rx * out + Math.sin(point.heading) * along;
      const z = pz + rz * out - Math.cos(point.heading) * along;
      const turn = Math.atan2(-rx, -rz);
      const color = kit.pick([0x7fb84e, 0x8cc25a, 0x9cc95e, 0xc2c46a]);
      const cos = Math.abs(Math.cos(turn));
      const sin = Math.abs(Math.sin(turn));
      const halfX = (w * cos + d * sin) / 2 + 0.15;
      const halfZ = (w * sin + d * cos) / 2 + 0.15;
      const plot = new Box2(new Vector2(x - halfX, z - halfZ), new Vector2(x + halfX, z + halfZ));
      // The paddies, Takeo yard and city sidewalk share a surface height.
      // Keep the full bank clear of adjacent plots and the city paving.
      if (insideCity(x, z, Math.hypot(w, d) / 2) || overRiver(x, z, Math.hypot(w, d) / 2)) return;
      // Plots turned the same way (along one straight) are compared in their
      // own frame: a turned plot's world box is far bigger than the plot.
      const hw = w / 2 + 0.15;
      const hd = d / 2 + 0.15;
      const overlaps = (other: FieldPlot) => {
        const skew = Math.abs(Math.sin(other.turn - turn));
        if (skew > 1e-3 && Math.abs(skew - 1) > 1e-3) return plot.intersectsBox(other.box);
        const dx = other.x - x;
        const dz = other.z - z;
        const u = Math.abs(dx * Math.cos(turn) - dz * Math.sin(turn));
        const v = Math.abs(dx * Math.sin(turn) + dz * Math.cos(turn));
        // A quarter turn swaps the other plot's width and depth.
        const [ow, od] = skew < 0.5 ? [other.hw, other.hd] : [other.hd, other.hw];
        return u < hw + ow && v < hd + od;
      };
      if (fieldPlots.some(overlaps)) return;
      if (landmarkPlots.some(({ center, radius }) => Math.hypot(center.x - x, center.y - z) <= radius + Math.hypot(w, d) / 2)) return;
      // Not over another stretch of road round a corner (the slowest check, so last).
      if (distanceToRoad(path, x, z) < edge + d / 2 - 0.5) return;
      fieldPlots.push({ x, z, hw, hd, turn, box: plot });
      // Houses keep off the paddies; sugar palms may still stand on their banks.
      taken.push({ x, z, radius: Math.min(w, d) / 2 - 2 });
      fields.add(x, -0.01, z, w, 0.05, d, 0xa88f62, turn);
      fields.add(x, 0, z, w - 1, 0.06, d - 1, color, turn);
    };

    const end = pathEnd(path);
    let lastCar = -Infinity;
    for (let s = path.start; s < end; s += 9) {
      sampleRoad(path, s, point);
      const zone = zoneAt(s);
      for (const side of [-1, 1]) {
        const rx = Math.cos(point.heading) * side;
        const rz = Math.sin(point.heading) * side;
        // The camera looks from the road's right.
        const near = side === 1;
        const { x: px, z: pz } = point;
        // Benches, hydrants and people standing keep to the inner side of the
        // pavement; the kerb side is the walkers' (`buildMovers`).
        const pavement = STREET / 2 + PAVEMENT * 0.72;
        if (zone === "market") {
          // Shoppers on the pavements; the market and shophouses are `buildMarket`'s.
          if (random() < 0.55) prop(walkers, PERSON_SCALE, px, pz, rx, rz, edge + 1.5, (random() - 0.5) * 6);
          continue;
        }
        if (zone === "city" && !nearCityJunction(px, pz, 2.7)) {
          if (random() < 0.65) prop(streetProps, KAYKIT_SCALE, px, pz, rx, rz, edge + 0.2, 0);
          if (random() < 0.55) prop(walkers, PERSON_SCALE, px, pz, rx, rz, edge + 0.8, 1.6);
        } else if (zone === "town") {
          if (random() < 0.6) prop(streetProps, KAYKIT_SCALE, px, pz, rx, rz, pavement, (random() - 0.5) * 6);
          if (random() < 0.35) prop(walkers, PERSON_SCALE, px, pz, rx, rz, pavement + random() * 0.2, (random() - 0.5) * 7);
        } else if (zone !== "city" && random() < 0.12) {
          prop(walkers, PERSON_SCALE, px, pz, rx, rz, edge + 1 + random() * 3, (random() - 0.5) * 7);
        }
        if (zone !== "city" && random() < 0.5) prop(["kk-bush"].filter(has), KAYKIT_SCALE * (1 + random()), px, pz, rx, rz, edge + 1 + random() * 6, (random() - 0.5) * 8);
        if (zone === "country") {
          // Paddies in rows back from the road, as along National Road 3.
          for (let row = 0; row < 3; row++) field(px, pz, rx, rz, 1 + row * 19 + random() * 3, (random() - 0.5) * 4);
          if (random() < (near ? 0.15 : 0.3)) farmhouse(px, pz, rx, rz, 24 + random() * 10);
          for (let k = 0; k < 2; k++) plant(palms, px, pz, rx, rz, 3 + random() * 50, (random() - 0.5) * 9);
        } else if (zone !== "city") {
          const town = zone === "town";
          if (random() < (town ? 0.55 : 0.25)) building(near ? lowBuildings : buildings, px, pz, rx, rz, near ? 9.5 : 1);
          for (let k = 0; k < (town ? 2 : 3); k++)
            plant(random() < 0.3 ? palms : trees, px, pz, rx, rz, 3 + random() * 45, (random() - 0.5) * 9);
        }
        // Parked cars by the left kerb (the oncoming side, never the robot's
        // lane), in the city and the town, and only on a straight.
        if (side === -1 && cars.length && (zone === "city" || zone === "town") &&
            !nearCityJunction(px, pz, 6) && s - lastCar > 14 && random() < 0.35) {
          const ahead = newRoadPoint();
          const behind = newRoadPoint();
          sampleRoad(path, s + 14, ahead);
          sampleRoad(path, s - 14, behind);
          if (Math.abs(ahead.heading - point.heading) < 0.01 && Math.abs(behind.heading - point.heading) < 0.01) {
            lastCar = s;
            const out = PARKED;
            placeModel(kit.pick(cars), px + rx * out, pz + rz * out, -point.heading, KAYKIT_SCALE);
          }
        }
      }
    }

    // The city's name where it begins, and the national roads' names where
    // the drive turns onto them, on the far pavement.
    const roadSign = (place: "city" | "road3" | "road6", s: number) => {
      sampleRoad(path, s, point);
      const sx = Math.cos(point.heading);
      const sz = Math.sin(point.heading);
      return placeSign(kit, this.group, place, signFont, point.x - sx * (edge - 0.6), point.z - sz * (edge - 0.6), Math.atan2(sx, sz));
    };
    this.citySign = roadSign("city", CITY_START - 6);
    this.fixedSigns.push(roadSign("road3", NR3_START + 16), roadSign("road6", MAP_STOPS[1]!.s - 22));

    for (const [key, batch] of placed) {
      const look = builtTree(key);
      if (look) for (const part of look.parts) batch.addTo(this.group, part.geometry, part.material as MeshLambertMaterial);
      else for (const part of models!.parts(key)) batch.addTo(this.group, part.geometry, kit.convert(part.material));
    }
    const paddy = kit.track(new MeshLambertMaterial());
    fields.addTo(this.group, SHAPES.BOX, kit.looks.ground === "flat" ? paddy : shadeGround(paddy, "paddy"));
    if (kit.looks.ground === "verge") this.buildVerge(path, taken, fieldPlots);
    walls.addTo(this.group, SHAPES.BOX, kit.track(new MeshLambertMaterial()));
    roofs.addTo(this.group, SHAPES.PYRAMID, kit.track(new MeshLambertMaterial()));
  }

  /**
   * Low grass along the pavements' edges (the `verge` look, `foliage.ts`),
   * thick at the kerb and thinning within a few metres, clear of the road, the
   * paddies, the river, the city and everything placed. A few tuft shapes,
   * each one instanced mesh per stretch of road; half as many on touch screens.
   */
  private buildVerge(path: RoadPath, taken: Footprint[], plots: FieldPlot[]) {
    const kit = this.kit;
    const random = seeded(77);
    const edge = STREET / 2 + PAVEMENT;
    const point = newRoadPoint();
    const end = pathEnd(path);

    const blocked = new DiscGrid();
    for (const { x, z, radius } of taken) if (radius > 0) blocked.add(x, z, radius);
    // The road (every stretch, so a corner's other side counts too) as discs.
    const road = new DiscGrid();
    for (let s = path.start; s < end; s += 2) {
      sampleRoad(path, s, point);
      road.add(point.x, point.z, edge + 0.05);
    }
    const cell = 16;
    const plotCells = new Map<string, FieldPlot[]>();
    for (const plot of plots) {
      for (let i = Math.floor(plot.box.min.x / cell); i <= Math.floor(plot.box.max.x / cell); i++) {
        for (let k = Math.floor(plot.box.min.y / cell); k <= Math.floor(plot.box.max.y / cell); k++) {
          const key = `${i},${k}`;
          const list = plotCells.get(key);
          if (list) list.push(plot);
          else plotCells.set(key, [plot]);
        }
      }
    }
    const onPlot = (x: number, z: number) =>
      plotCells.get(`${Math.floor(x / cell)},${Math.floor(z / cell)}`)?.some((p) => {
        const dx = x - p.x;
        const dz = z - p.z;
        const cos = Math.cos(p.turn);
        const sin = Math.sin(p.turn);
        return Math.abs(dx * cos - dz * sin) < p.hw && Math.abs(dx * sin + dz * cos) < p.hd;
      }) ?? false;

    const shapes = [tuftGeometry(1, 7), tuftGeometry(2, 8), tuftGeometry(3, 6)];
    const batches = shapes.map(() => new Batch());
    const tints = [0xffffff, 0xeef5dc, 0xf7f0d2, 0xdbe8cf].map((c) => new Color(c));

    const coarse = typeof matchMedia !== "undefined" && matchMedia("(pointer: coarse)").matches;
    const step = 0.9;
    const perSide = 3 / (coarse ? 2 : 1);
    const reach = 3.5;
    for (let s = path.start; s < end; s += step) {
      sampleRoad(path, s, point);
      const zone = zoneAt(s);
      if (zone === "market" || zone === "city") continue;
      const ax = Math.sin(point.heading);
      const az = -Math.cos(point.heading);
      for (const side of [-1, 1]) {
        const rx = Math.cos(point.heading) * side;
        const rz = Math.sin(point.heading) * side;
        for (let n = 0; n < perSide; n++) {
          if (n + 1 > perSide && random() > perSide % 1) break;
          const out = edge + 0.15 + reach * random() ** 2.2;
          const along = (random() - 0.5) * step;
          const x = point.x + rx * out + ax * along;
          const z = point.z + rz * out + az * along;
          if (road.hits(x, z) || blocked.hits(x, z, 0.3) || overRiver(x, z, 0.5) || insideCity(x, z, 0.5) || onPlot(x, z)) continue;
          // Shorter away from the kerb.
          const fade = 1 - (out - edge) / (reach + 0.5);
          const tall = (0.28 + random() * 0.17) * (0.6 + 0.4 * fade);
          const wide = 0.8 + random() * 0.4;
          batches[Math.floor(random() * shapes.length)]!.add(x, 0, z, wide, tall, wide, tints[Math.floor(random() * tints.length)]!, random() * 6, false);
        }
      }
    }
    const material = kit.track(tuftMaterial());
    batches.forEach((batch, i) => batch.addTo(this.group, shapes[i]!, material));
  }

  /**
   * Cars in the oncoming lane along the full length of the road.
   * Each model is one instanced mesh per material whose matrices `update`
   * rewrites every frame, so a few dozen of them cost a few draw calls.
   */
  private buildMovers(path: RoadPath) {
    const models = this.kit.models;
    if (!models) return;
    const kit = this.kit;
    const random = seeded(7);
    const end = pathEnd(path);
    const length = end - path.start;
    const point = newRoadPoint();
    const position = new Vector3();
    const rotation = new Quaternion();
    const scale = new Vector3();
    const wrap = (s: number) => path.start + (((s - path.start) % length) + length) % length;
    /** A matrix at road distance `s`, `offset` right of the middle, facing along the road (or back). */
    const pose = (out: Matrix4, s: number) => {
      sampleRoad(path, s, point);
      const x = point.x - Math.cos(point.heading) * ONCOMING_LANE;
      position.set(x, roadHeight(s), point.z - Math.sin(point.heading) * ONCOMING_LANE);
      onRoadSurface(point.heading, s, rotation);
      return out.compose(position, rotation, scale.setScalar(KAYKIT_SCALE));
    };

    const groups = new Map<string, ((time: number, out: Matrix4) => void)[]>();
    const add = (key: string, place: (time: number, out: Matrix4) => void) => {
      const list = groups.get(key) ?? [];
      list.push(place);
      groups.set(key, list);
    };

    // Oncoming cars, spread along the whole road. One lane, one pace: they
    // keep their gaps (at their own speeds they would drive through each other).
    const cars = models.keys("kk-car-").filter((key) => models.parts(key).length);
    const traffic = Math.max(1, Math.round(length / 35));
    const spacing = length / traffic;
    const speed = 8.5;
    for (let i = 0; cars.length && i < traffic; i++) {
      // At least 35 * 0.4 = 14 apart, more than two car lengths.
      const start = waitingTrafficDistance(i, spacing, random());
      add(kit.pick(cars), (time, out) => pose(out, wrap(start - speed * time)));
    }

    for (const [key, place] of groups) {
      const meshes = models.parts(key).map((part) => {
        const mesh = new InstancedMesh(part.geometry, kit.convert(part.material), place.length);
        mesh.instanceMatrix.setUsage(DynamicDrawUsage);
        // They move: their bounds are never up to date.
        mesh.frustumCulled = false;
        this.group.add(mesh);
        return mesh;
      });
      this.movers.push({ meshes, place });
    }
  }

  /**
   * Car ferries crossing the river beside the bridge, one each side of it
   * (`FERRY_LANES`), from landing to landing and back (`ferryAt`): wide steel
   * barges, double-ended, with a ramp at each end that comes down onto the
   * landing, white bulwarks, a wheelhouse up on a tower over the far side,
   * and three lanes of cars on the deck. Each ferry's boxes are one
   * instanced mesh and each car model one more.
   */
  private buildFerries() {
    const kit = this.kit;
    const models = kit.models;
    const L = FERRY_LENGTH;
    const B = FERRY_BEAM;
    const deck = 0.54;
    const hull = 0x2f5d8a;
    const white = 0xf1efe8;
    // Everyday cars and taxis; no police on the ferry.
    const cars = models?.keys("kk-car-").filter((key) => !key.includes("police") && models.parts(key).length) ?? [];
    const random = seeded(23);
    const rampMaterial = kit.solid(0x5a5f66);
    const rampLength = FERRY_RAMP + 0.7;

    for (const [i, lane] of FERRY_LANES.entries()) {
      const ferry = new Group();
      ferry.position.set((RIVER_WEST + RIVER_EAST) / 2, -RIVER_DEPTH, lane);
      const boxes = new Batch(Infinity);
      // The hull: blue, a red band at the waterline, a white sheer strake, a grey deck with lane lines.
      // No two faces share a plane, or they flicker as the camera moves: the
      // hull's top sits under the deck plate, and the bands stand well clear of its sides.
      boxes.add(0, -0.7, 0, L, 1.18, B, hull);
      boxes.add(0, -0.14, 0, L + 0.12, 0.16, B + 0.12, 0xa8402f);
      boxes.add(0, 0.36, 0, L + 0.16, 0.2, B + 0.16, white);
      boxes.add(0, 0.5, 0, L - 0.1, 0.04, B - 0.2, 0x7d8288);
      for (const z of [-1.1, 1.1]) boxes.add(0, deck, z, L - 1.6, 0.03, 0.08, 0xe9e4d8);
      // Bulwarks along both sides, open at the ends for the ramps, with life rings.
      for (const side of [-1, 1]) {
        boxes.add(0, deck, side * (B / 2 - 0.08), L - 0.5, 0.72, 0.16, white);
        boxes.add(0, deck + 0.72, side * (B / 2 - 0.08), L - 0.5, 0.06, 0.22, 0x2b3a4a);
        for (const x of [-L / 4, L / 4]) boxes.add(x, deck + 0.14, side * (B / 2 + 0.02), 0.46, 0.46, 0.06, 0xf26b2a);
      }
      // The wheelhouse, on a tower over the upstream side, with the flag above it.
      const tz = -(B / 2 + 0.55);
      boxes.add(0, -0.5, tz, 2.8, 1, 1.2, hull);
      boxes.add(0, 0.5, tz, 1.3, 2.6, 1.1, white);
      boxes.add(0, 3.1, tz + 0.35, 3.4, 1.4, 2.3, white);
      boxes.add(0, 3.55, tz + 0.35, 3.46, 0.5, 2.36, 0x2b3a4a);
      boxes.add(0, 4.5, tz + 0.35, 3.9, 0.14, 2.7, hull);
      boxes.add(1.2, 4.64, tz, 0.08, 1.3, 0.08, 0x2b3a4a);
      boxes.add(1.55, 5.62, tz, 0.62, 0.1, 0.03, 0x2f4ea3);
      boxes.add(1.55, 5.42, tz, 0.62, 0.2, 0.03, 0xc9302c);
      boxes.add(1.55, 5.32, tz, 0.62, 0.1, 0.03, 0x2f4ea3);

      // Three lanes of cars, three to a lane, facing across the river.
      const rows = [-(L - 1.4) / 3, 0, (L - 1.4) / 3];
      const lanes = [-2.2, 0, 2.2];
      const picks = cars;
      const placed = new Map<string, Batch>();
      for (const z of lanes) {
        for (const x of rows) {
          const turn = random() < 0.5 ? Math.PI / 2 : -Math.PI / 2;
          const key = picks.length ? picks[Math.floor(random() * picks.length)]! : "";
          if (key) {
            const batch = placed.get(key) ?? new Batch(Infinity);
            batch.add(x, deck + 0.02, z, KAYKIT_SCALE, KAYKIT_SCALE, KAYKIT_SCALE, 0xffffff, turn, false);
            placed.set(key, batch);
          } else {
            boxes.add(x, deck, z, 3.4, 0.8, 1.7, kit.pick([0xc94f3d, 0xe8e4da, 0x3d6f9c, 0x2b2f36]));
            boxes.add(x - 0.2, deck + 0.8, z, 1.8, 0.6, 1.5, 0x2b3a4a);
          }
        }
      }
      boxes.addTo(ferry, SHAPES.BOX, kit.track(new MeshLambertMaterial()));
      for (const [key, batch] of placed) {
        for (const part of models!.parts(key)) batch.addTo(ferry, part.geometry, kit.convert(part.material));
      }

      // A ramp at each end, hinged at the deck's edge.
      const ramps = [-1, 1].map((side) => {
        const hinge = new Group();
        hinge.position.set((side * L) / 2, deck, 0);
        const plate = new Mesh(SHAPES.BOX, rampMaterial);
        plate.scale.set(rampLength, 0.12, B - 1.6);
        plate.position.set((side * rampLength) / 2, 0, 0);
        hinge.add(plate);
        ferry.add(hinge);
        return hinge;
      }) as [Group, Group];

      this.riverGroup.add(ferry);
      this.ferries.push({ group: ferry, ramps, phase: i * (FERRY_DOCKED + FERRY_CROSSING) + 3 });
    }
  }

  /** Reuse a small number of skinned people along the camera's stretch of pavement. */
  private buildWalkers(path: RoadPath) {
    const random = seeded(315);
    const point = newRoadPoint();
    const start = newRoadPoint();
    const patterns = ["man", "woman"] as const;
    const pools = patterns.map((model) => {
      const people = [];
      for (let i = 0; i < 5; i++) {
        const actor = townActor(this.kit, model, "walk", 0.37 + i * 0.012);
        if (!actor) break;
        actor.group.visible = false;
        this.group.add(actor.group);
        this.walkers.push(actor.group);
        people.push(actor);
      }
      return people;
    });
    const count = pools[0]!.length + pools[1]!.length;
    if (!count) return () => {};
    const shadows = new InstancedMesh(new PlaneGeometry(1.22, 0.94).rotateX(-Math.PI / 2), this.kit.shadowMaterial(), count);
    shadows.instanceMatrix.setUsage(DynamicDrawUsage);
    shadows.frustumCulled = false;
    shadows.renderOrder = 1;
    this.group.add(shadows);
    const routes: { s: number; offset: number; pool: 0 | 1; speed: number; phase: number }[] = [];
    const stretch = 13;
    const radius = 0.3;
    const turnLength = Math.PI * radius;
    const cycleLength = 2 * (stretch + turnLength);
    for (let s = -70, i = 0; s < this.distances.at(-1)! + 60; s += 18, i++) {
      // Not across home's driveway, where the car pulls out.
      if (s < 10 && s + stretch > -10) continue;
      sampleRoad(path, s, start);
      sampleRoad(path, s + stretch + radius, point);
      const zone = zoneAt(s);
      if (zone !== zoneAt(s + stretch + radius) || Math.abs(start.heading - point.heading) > 0.04) continue;
      if (zone !== "city" && zone !== "market" && (zone !== "town" || i % 3 === 0)) continue;
      const side = i % 3 === 1 ? 1 : -1;
      const pool = i % 2 === 0 ? 0 : 1;
      routes.push({ s, offset: side * (STREET / 2 + 0.7), pool, speed: 1.12 + random() * 0.32, phase: random() * cycleLength });
      if (zone === "city" && i % 3 === 0) {
        routes.push({ s, offset: STREET / 2 + 0.7, pool: pool === 0 ? 1 : 0, speed: 1.17 + random() * 0.31, phase: random() * cycleLength });
      }
    }
    const used: [number, number] = [0, 0];
    const body = new Sphere(new Vector3(), WALKER_RADIUS);
    return (time: number, distance: number) => {
      used.fill(0);
      let visible = 0;
      for (const { s, offset, pool, speed, phase } of routes) {
        if (Math.abs(s + stretch / 2 - distance) > 54) continue;
        const actor = pools[pool]![used[pool]];
        if (!actor) continue;
        used[pool]++;

        // Distance drives both the foot cycle and the position. Walk around
        // a small arc at either end so the feet keep moving through the turn.
        const travelled = time * speed + phase;
        const loop = travelled % cycleLength;
        const back = loop >= stretch + turnLength;
        const lap = back ? loop - stretch - turnLength : loop;
        const turn = Math.max(0, lap - stretch) / radius;
        const along = Math.min(lap, stretch) + radius * Math.sin(turn);
        const across = radius * Math.cos(turn);
        sampleRoad(path, s + (back ? stretch - along : along), point);
        const out = offset + (back ? across : -across);
        body.center.set(point.x + Math.cos(point.heading) * out, WALKER_MIDDLE, point.z + Math.sin(point.heading) * out);
        if (this.view && !this.view.intersectsSphere(body)) {
          this.show(actor.group, false);
          continue;
        }
        actor.group.position.set(point.x + Math.cos(point.heading) * out, 0.018, point.z + Math.sin(point.heading) * out);
        actor.group.rotation.y = Math.PI - point.heading - (back ? Math.PI : 0) - turn;
        this.show(actor.group, true);
        actor.sample(travelled * actor.cycle / actor.stride);
        const { x, z } = actor.group.position;
        shadows.setMatrixAt(visible++, this.scratch.makeTranslation(x, 0.014, z));
      }
      for (const [i, pool] of pools.entries()) {
        for (let j = used[i]!; j < pool.length; j++) this.show(pool[j]!.group, false);
      }
      shadows.count = visible;
      shadows.instanceMatrix.needsUpdate = true;
    };
  }

  /**
   * Takes what the camera can't see out of the map: the landmarks, and the
   * people walking (`update`, which must run after it). three.js skips drawing
   * most of what is out of view by itself, but not the rigged people, and it
   * still works out the matrices of every part and joint (most of the map's
   * nodes) each frame. Expects the camera and the map's parent to be in place.
   */
  cull(camera: PerspectiveCamera) {
    if (!this.group.visible) return;
    this.group.updateWorldMatrix(true, false);
    this.viewMatrix
      .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      .multiply(this.group.matrixWorld);
    this.view = (this.view ?? new Frustum()).setFromProjectionMatrix(this.viewMatrix);
    this.landmarks.forEach(({ group }, i) => this.show(group, this.view!.intersectsSphere(this.landmarkBounds[i]!)));
  }

  /** Puts a part of the map in or takes it out; before the first `cull` it only hides it, so loading can warm it up. */
  private show(part: Object3D, shown: boolean) {
    part.visible = shown;
    if (!this.view || shown === (part.parent !== null)) return;
    if (shown) this.group.add(part);
    else part.removeFromParent();
  }

  /** Moves the traffic and updates figures near the current stretch of road. */
  update(time: number, distance: number, animatePeople: boolean, trafficTime: number) {
    if (!this.group.visible) return;
    if (trafficTime !== this.trafficSample) {
      this.trafficSample = trafficTime;
      const scratch = this.scratch;
      for (const { meshes, place } of this.movers) {
        place.forEach((at, i) => {
          at(trafficTime, scratch);
          for (const mesh of meshes) mesh.setMatrixAt(i, scratch);
        });
        for (const mesh of meshes) mesh.instanceMatrix.needsUpdate = true;
      }
    }
    const peopleTime = animatePeople ? time : 0;
    const ferry = this.ferry;
    for (const [i, { group, ramps, phase }] of this.ferries.entries()) {
      ferryAt(peopleTime, phase, ferry);
      group.position.x = ferry.x;
      // A slow bob and roll on the current.
      group.position.y = -RIVER_DEPTH + Math.sin(peopleTime * 1.1 + i * 2) * 0.04;
      group.rotation.x = Math.sin(peopleTime * 0.8 + i) * 0.01;
      // Raised for sailing, down onto the landing once tied up.
      ramps[0].rotation.z = -lerp(RAMP_RAISED, RAMP_DOWN, ferry.west);
      ramps[1].rotation.z = lerp(RAMP_RAISED, RAMP_DOWN, ferry.east);
    }
    this.updateWalkers(peopleTime, distance);
    this.landmarks.forEach(({ group, animate }, index) => {
      if (group.parent) animate?.(Math.abs(distance - this.distances[index]!) < 58 ? peopleTime : undefined);
    });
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
    // Behind the walkers' line along the kerb.
    const out = STREET / 2 + 1.1;
    for (let s = path.start + 8; s < pathEnd(path); s += LAMP_SPACING) {
      sampleRoad(path, s, point);
      // Clear of the city's crossings, home's driveway and the market's sign.
      if (nearCityJunction(point.x, point.z, 1) || Math.abs(s) < 6 || Math.abs(s - 27) < 4) continue;
      // Not on a corner, where the pavement turns away.
      sampleRoad(path, s + 10, ahead);
      sampleRoad(path, s - 10, behind);
      if (Math.abs(ahead.heading - behind.heading) > 0.05) continue;
      const rx = Math.cos(point.heading);
      const rz = Math.sin(point.heading);
      const x = point.x - rx * out;
      const z = point.z - rz * out;
      // Up on the bridge with the road.
      const y = roadHeight(s);
      posts.add(x, y - 0.05, z, 0.14, 3.25, 0.14, 0x2b3445);
      heads.add(x + rx * 0.5, y + 3.15, z + rz * 0.5, 0.9, 0.18, 0.4, 0xfff3d6, -point.heading);
      pools.add(x + rx * 1.2, y + 0.04, z + rz * 1.2, 7, 1, 7, 0xffffff);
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
    posts.addTo(this.group, SHAPES.POST, kit.track(new MeshLambertMaterial()));
    heads.addTo(this.group, SHAPES.BOX, kit.lit(0xfff3d6, 0xffd38a, 2.4));
    pools.addTo(this.group, new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), poolMaterial);
  }

  setPresence(presence: number) {
    if (presence === this.presence) return;
    this.presence = presence;
    this.group.visible = presence > 0.001;
    for (const material of this.kit.materials) {
      material.opacity = (material.userData.baseOpacity as number) * presence;
    }
    const fading = presence < 0.999;
    if (fading !== this.fading) {
      this.fading = fading;
      for (const { copy, mesh } of this.depthPass) {
        if (fading) mesh.add(copy);
        else copy.removeFromParent();
      }
      this.setSolid(!fading);
    }
    this.applyPools();
  }

  /**
   * Fully faded in, the map draws solid: see-through, every mesh was drawn
   * back to front and blended, so a phone shaded each pixel under the nearest
   * house too. Its far end still fades: the camera looks down on the road,
   * the horizon haze fills everything past the map, and the fog has turned
   * the map the haze's colour well before the far plane. Only the materials
   * that are see-through for good (shadows, glows) stay so.
   */
  setSolid(solid: boolean) {
    for (const material of this.kit.materials) {
      const transparent = !solid || material.userData.seeThrough === true;
      if (material.transparent === transparent) continue;
      material.transparent = transparent;
      // three.js builds solid materials with their own shader variant.
      material.needsUpdate = true;
    }
  }

  /**
   * 0 by day … 1 at night: windows, lamps and party lights glow. They come on
   * at dusk (from about a quarter dark) rather than fading up all afternoon.
   */
  setNight(night: number) {
    const t = Math.min(1, Math.max(0, (night - 0.25) / 0.45));
    night = t * t * (3 - 2 * t);
    if (Math.abs(night - this.night) < 1e-3) return;
    this.night = night;
    for (const { material, strength } of this.kit.nightGlow) material.emissiveIntensity = strength * night;
    this.applyPools();
  }

  private applyPools() {
    const opacity = 0.9 * this.night * this.presence;
    for (const material of this.kit.pools) {
      material.opacity = opacity;
      material.visible = opacity > 0;
    }
  }

  /** World position above experience stop `index`'s landmark, where its card hangs. */
  signAnchor(index: number, out: Vector3) {
    const landmark = this.landmarks[index + 1];
    return landmark ? landmark.anchor.getWorldPosition(out) : out.set(0, -1e4, 0);
  }

  /** Writes the names on the road signs (home's province, the city); `force` repaints them anyway, once fonts load. */
  setPlaces(places: { home: string; city: string }, force = false, font?: string) {
    if (!force && places.home === this.places.home && places.city === this.places.city) return;
    this.places = { ...places };
    this.landmarks[0]?.sign?.rename(places.home, font);
    this.citySign?.rename(places.city, font);
    if (force) {
      for (const sign of this.fixedSigns) sign.rename("", font);
      this.kit.redrawLettering();
    }
  }

  dispose() {
    // Back in the map, so they are disposed with it.
    for (const { group } of this.landmarks) this.group.add(group);
    for (const walker of this.walkers) this.group.add(walker);
    disposeTree(this.group);
    // Detached unless the map was fading; they share a few materials and the meshes' geometry.
    for (const { copy } of this.depthPass) (copy.material as Material).dispose();
  }
}
