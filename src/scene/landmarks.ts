import {
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  NormalBlending,
  Object3D,
  PlaneGeometry,
  SkinnedMesh,
  SphereGeometry,
  type Material,
  type Texture,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { chosenLooks, treeVariants, type TreeVariant } from "./foliage";
import { HOME_GARAGE, PAVEMENT, seeded, type LandmarkKind, type ROAD_PLACES } from "./townLayout";
import {
  facadeTextures,
  jsSlideTexture,
  latticeTexture,
  pitchSlideTexture,
  placeSignTexture,
  radialGlow,
  taskBoardTexture,
  whiteboardTexture,
  wordmarkTexture,
} from "./textures";
import type { TownModels } from "./townModels";
import { gesture, townActor } from "./townPeople";

/** Kenney's town models are about this many times smaller than the map. */
export const MODEL_SCALE = 7;
/** KayKit's city pieces: one 2-unit tile is a building's 8-unit plot. */
export const KAYKIT_SCALE = 4;
/** People (about 3.75 tall in their pack) come out 2 tall: a little big, so they read from the camera. */
export const PERSON_SCALE = 0.54;

/**
 * Low-poly pieces for the experience map, and the landmark at each stop.
 *
 * A landmark is built in its own frame: the origin is on the kerb in front of
 * it, +z points across the road (its front faces the street) and it stands in
 * -z, within about 15 units either side and 28 units deep.
 *
 * Walls stand on their floor slab, never down through it to the ground: two
 * colours sharing a face flicker as the camera moves (`landmarks.test.ts`).
 */

/** Shared geometries: unit shapes, scaled per mesh. */
const BOX = new BoxGeometry(1, 1, 1);
const BALL = new SphereGeometry(0.5, 14, 10);
const POST = new CylinderGeometry(0.5, 0.5, 1, 12);
const DISC = new CylinderGeometry(0.5, 0.5, 1, 32);
/** A square pyramid, 1 × 1 at the base and 1 tall, base at y = 0. */
const PYRAMID = new ConeGeometry(Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4).translate(0, 0.5, 0);
const CROWN = new IcosahedronGeometry(0.5, 0);
const GLOW = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

const SKIN = [0xf1c9a5, 0xd9a47c, 0xb57e57, 0x8d5a3b];
const HAIR = [0x1f1a17, 0x3a2a20, 0x2b2b33];
const SHIRTS = [0x4f8fe0, 0xe0644f, 0x5cb87a, 0xf2c14e, 0x9b6fd6, 0xf08fb3, 0x3fb6b2, 0xf4f4f4];

/** Distance from the camera where the map starts fading out (`fadeWithDistance`). */
export const FADE_START = 140;

/**
 * Fades the map out with distance before the camera's far plane (220) cuts
 * it off, so its far edge never shows as a line, even while the map itself
 * is half faded in. Uses the fog's depth, so it needs the scene's fog.
 */
function fadeWithDistance(shader: { fragmentShader: string }) {
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <fog_fragment>",
    `#include <fog_fragment>
    #ifdef USE_FOG
      gl_FragColor.a *= 1.0 - smoothstep(${FADE_START.toFixed(1)}, 205.0, vFogDepth);
    #endif`,
  );
}

/**
 * Materials of the map, so they can all fade in and out, and the ones that
 * light up at night (windows, lamps, string lights).
 */
export class Kit {
  readonly materials: Material[] = [];
  /** Lambert materials whose emissive glow follows the night, with their full strength. */
  readonly nightGlow: { material: MeshLambertMaterial; strength: number }[] = [];
  /** Additive light pools on the ground, shown only at night. */
  readonly pools: MeshBasicMaterial[] = [];
  private readonly solids = new Map<number, MeshLambertMaterial>();
  private readonly lights = new Map<string, MeshLambertMaterial>();
  private poolTexture: Texture | null = null;
  private contactShadow: MeshBasicMaterial | null = null;
  private readonly converted = new Map<Material, MeshLambertMaterial>();
  /** Canvases with lettering, painted again once the fonts load. */
  private readonly lettering: Texture[] = [];
  readonly random = seeded(42);
  /** The grass and trees' look (`foliage.ts`). */
  readonly looks = chosenLooks();
  private treeLooks: TreeVariant[] | null | undefined;

  constructor(readonly models?: TownModels) {}

  /** The built trees of the chosen look, or null for the packed models. */
  trees(): TreeVariant[] | null {
    if (this.treeLooks === undefined) this.treeLooks = treeVariants(this.looks.trees, (m) => this.track(m));
    return this.treeLooks;
  }

  /** A lit, fading copy of a model's material (Lambert, so the time of day reaches it). */
  convert(material: Material): MeshLambertMaterial {
    let copy = this.converted.get(material);
    if (!copy) {
      const source = material as Material & { map?: Texture | null; color?: { getHex(): number } };
      copy = this.track(new MeshLambertMaterial({
        map: source.map ?? null,
        color: source.color?.getHex() ?? 0xffffff,
        vertexColors: material.vertexColors,
      }));
      this.converted.set(material, copy);
    }
    return copy;
  }

  /**
   * Adds model `key` at (x, z), turned by `turn` (its front faces +z
   * unturned), `scale` times its size; people are posed. Undefined without
   * the models, so the caller can build its own.
   */
  model(parent: Object3D, key: string, x: number, z: number, scale = MODEL_SCALE, turn = 0, pose?: "idle" | "sit", y = 0) {
    const object = this.models?.place(key, scale, pose);
    if (!object) return undefined;
    object.position.set(x, y, z);
    object.rotation.y = turn;
    object.traverse((node) => {
      if (node instanceof Mesh) {
        node.material = Array.isArray(node.material) ? node.material.map((m) => this.convert(m)) : this.convert(node.material);
        if (node instanceof SkinnedMesh) node.frustumCulled = false;
      }
    });
    parent.add(object);
    return object;
  }

  track<T extends Material>(material: T): T {
    // See-through for good (shadows, glows) or only while the map fades (`setSolid`).
    material.userData.seeThrough =
      material.transparent ||
      material.opacity < 1 ||
      !material.depthWrite ||
      material.blending !== NormalBlending;
    material.transparent = true;
    material.userData.baseOpacity = material.opacity;
    material.onBeforeCompile = fadeWithDistance;
    this.materials.push(material);
    return material;
  }

  /** A copy of a tracked material, which fades and lights up at night along with it. */
  twin(material: Material): Material {
    const copy = material.clone();
    // `clone` leaves these two behind.
    copy.onBeforeCompile = material.onBeforeCompile;
    copy.customProgramCacheKey = material.customProgramCacheKey;
    if (this.materials.includes(material)) this.materials.push(copy);
    if (this.pools.includes(material as MeshBasicMaterial)) this.pools.push(copy as MeshBasicMaterial);
    const glow = this.nightGlow.find((lit) => lit.material === material);
    if (glow) this.nightGlow.push({ material: copy as MeshLambertMaterial, strength: glow.strength });
    return copy;
  }

  /** Plain matte colour. */
  solid(color: number): MeshLambertMaterial {
    let material = this.solids.get(color);
    if (!material) {
      material = this.track(new MeshLambertMaterial({ color }));
      this.solids.set(color, material);
    }
    return material;
  }

  /** A colour that glows `glow` at night (a window, a bulb), `strength` times as bright. */
  lit(color: number, glow: number, strength = 1): MeshLambertMaterial {
    const key = `${color}:${glow}:${strength}`;
    let material = this.lights.get(key);
    if (!material) {
      material = this.track(new MeshLambertMaterial({ color, emissive: glow, emissiveIntensity: 0 }));
      this.nightGlow.push({ material, strength });
      this.lights.set(key, material);
    }
    return material;
  }

  /** Walls with windows that light up at night. */
  facade(wall: string, columns: number, rows: number, lit = 0.55): MeshLambertMaterial {
    const { map, glow } = facadeTextures(wall, columns, rows, this.random, lit);
    const material = this.track(
      new MeshLambertMaterial({ map, emissiveMap: glow, emissive: 0xffd08a, emissiveIntensity: 0 }),
    );
    this.nightGlow.push({ material, strength: 1.1 });
    return material;
  }

  /** Always-lit picture (a screen). */
  screen(map: Texture): MeshBasicMaterial {
    return this.track(new MeshBasicMaterial({ map, toneMapped: false }));
  }

  shadowMaterial() {
    this.contactShadow ??= this.track(new MeshBasicMaterial({
      map: radialGlow("#26343b", 0.3),
      depthWrite: false,
    }));
    return this.contactShadow;
  }

  shadow(parent: Object3D) {
    const mesh = new Mesh(GLOW, this.shadowMaterial());
    mesh.scale.set(1.22, 1, 0.94);
    mesh.position.y = 0.006;
    mesh.renderOrder = 1;
    parent.add(mesh);
  }

  /** A soft pool of light on the ground, `size` across, seen only at night. */
  pool(parent: Object3D, x: number, z: number, size: number, color = "#ffcf8a", y = 0.06) {
    this.poolTexture ??= radialGlow(color, 0.9);
    const material = new MeshBasicMaterial({
      map: this.poolTexture,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: AdditiveBlending,
      toneMapped: false,
    });
    this.pools.push(material);
    const mesh = new Mesh(GLOW, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(size, 1, size);
    mesh.userData.keep = true;
    parent.add(mesh);
    return mesh;
  }

  /** Keeps a lettered texture (`textures.ts`) to paint again once the fonts load. */
  letters<T extends Texture>(texture: T): T {
    this.lettering.push(texture);
    return texture;
  }

  redrawLettering() {
    for (const texture of this.lettering) (texture.userData.redraw as (() => void) | undefined)?.();
  }

  pick<T>(list: readonly T[]): T {
    return list[Math.floor(this.random() * list.length)]!;
  }
}

/** Adds a mesh of `geometry` scaled to (w, h, d), its base at `y`. */
function put(
  parent: Object3D,
  geometry: BufferGeometry,
  material: Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  turn = 0,
): Mesh {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(x, y + h / 2, z);
  if (geometry === PYRAMID) mesh.position.y = y;
  mesh.scale.set(w, h, d);
  mesh.rotation.y = turn;
  parent.add(mesh);
  return mesh;
}

/** A box from y to y + h, centred on (x, z). */
const box = (p: Object3D, m: Material, x: number, z: number, w: number, d: number, h: number, y = 0, turn = 0) =>
  put(p, BOX, m, x, y, z, w, h, d, turn);

export function tree(kit: Kit, parent: Object3D, x: number, z: number, size = 1, crown?: number) {
  const built = crown === undefined ? kit.trees() : null;
  if (built) {
    const look = kit.pick(built);
    const holder = new Group();
    holder.position.set(x, 0, z);
    holder.rotation.y = kit.random() * 6;
    holder.scale.setScalar(size * 1.15);
    for (const { geometry, material } of look.parts) holder.add(new Mesh(geometry, material));
    parent.add(holder);
    return;
  }
  if (crown === undefined && kit.model(parent, kit.random() < 0.6 ? "tree-large" : "tree-small", x, z, MODEL_SCALE * size, kit.random() * 6)) return;
  const color = crown ?? kit.pick([0x5f9e4f, 0x4f8c45, 0x6dab55, 0x3f7a3f]);
  put(parent, POST, kit.solid(0x6b4a33), x, 0, z, 0.35 * size, 1.4 * size, 0.35 * size);
  put(parent, CROWN, kit.solid(color), x, 1.1 * size, z, 2.4 * size, 2.2 * size, 2.4 * size, kit.random() * 3);
}

/** A sugar palm, Cambodia's tree, about 9.5 tall at size 1. */
export function palm(kit: Kit, parent: Object3D, x: number, z: number, size = 1) {
  if (kit.model(parent, kit.pick(["palm-tall", "palm", "palm-bend"]), x, z, MODEL_SCALE * size, kit.random() * 6)) return;
  put(parent, POST, kit.solid(0x7a5a3c), x, 0, z, 0.35 * size, 8 * size, 0.35 * size);
  put(parent, CROWN, kit.solid(0x4f8c45), x, 7.5 * size, z, 3.6 * size, 1.6 * size, 3.6 * size, kit.random() * 3);
}

/** A road sign that can be renamed (when the language changes). */
export interface PlaceSign {
  group: Group;
  rename(name: string, font?: string): void;
}

/** A roadside place sign, with its painted face toward +z. */
export function placeSign(kit: Kit, parent: Object3D, place: keyof typeof ROAD_PLACES, font: string, x: number, z: number, turn = 0): PlaceSign {
  const group = new Group();
  group.position.set(x, 0, z);
  group.rotation.y = turn;
  const width = place === "city" ? 3.5 : 2.9;
  for (const side of [-1, 1]) {
    const postX = side * width * 0.29;
    if (!kit.model(group, "sign-post", postX, -0.14, 4.5)) {
      put(group, POST, kit.solid(0x848e96), postX, 0, -0.14, 0.12, 2.15, 0.12);
    }
  }
  const face = kit.track(new MeshLambertMaterial({ map: placeSignTexture(place, "", font) }));
  const backing = kit.solid(0x899499);
  const board = new Mesh(new BoxGeometry(width, width * 0.4125, 0.09), [backing, backing, backing, backing, face, backing]);
  board.position.y = 2.02;
  board.userData.keep = true;
  group.add(board);
  parent.add(group);
  return {
    group,
    rename(name, family = font) {
      face.map?.dispose();
      face.map = placeSignTexture(place, name, family);
      face.needsUpdate = true;
    },
  };
}

/** A person, about 2 tall, facing +z turned by `turn`. Seated people are shorter, without legs. */
export function person(kit: Kit, parent: Object3D, x: number, z: number, turn = 0, seated = false, shirt?: number) {
  const poses = kit.models?.keys(seated ? "sit-" : "stand-") ?? [];
  const someone = poses.length ? kit.model(parent, kit.pick(poses), x, z, PERSON_SCALE, turn) : undefined;
  if (someone) return someone;
  const figure = new Group();
  figure.position.set(x, 0, z);
  figure.rotation.y = turn;
  const base = seated ? 0.45 : 0;
  if (!seated) {
    box(figure, kit.solid(0x2c3445), -0.1, 0, 0.16, 0.2, 0.7);
    box(figure, kit.solid(0x2c3445), 0.1, 0, 0.16, 0.2, 0.7);
  }
  box(figure, kit.solid(shirt ?? kit.pick(SHIRTS)), 0, 0, 0.5, 0.28, 0.62, base + (seated ? 0 : 0.7));
  const headY = base + (seated ? 0.62 : 1.32);
  put(figure, BALL, kit.solid(kit.pick(SKIN)), 0, headY, 0, 0.36, 0.38, 0.36);
  put(figure, BALL, kit.solid(kit.pick(HAIR)), 0, headY + 0.12, -0.03, 0.38, 0.26, 0.38);
  parent.add(figure);
  return figure;
}

/** A street lamp-like bulb on a post, glowing at night, with its light pool. */
function lampPost(kit: Kit, parent: Object3D, x: number, z: number, height = 3) {
  put(parent, POST, kit.solid(0x2b3445), x, 0, z, 0.14, height, 0.14);
  put(parent, BALL, kit.lit(0xfff3d6, 0xffd38a, 2.2), x, height, z, 0.42, 0.42, 0.42);
  kit.pool(parent, x, z, 6);
}

export interface Landmark {
  group: Group;
  /** Where the stop's card hangs, in the landmark's frame. */
  anchor: Object3D;
  /** How far the landmark reaches back from the road, to keep other buildings clear. */
  depth: number;
  /** Its place-name sign, if it has one (home's province). */
  sign?: PlaceSign;
  /** A few local character performances, sampled only when the camera is nearby. */
  animate?: (time?: number) => void;
}

type Performance = (time: number) => void;
type Actor = NonNullable<ReturnType<typeof townActor>>;
type CastMember = { group: Group; perform: Performance };

function cast(
  kit: Kit,
  stage: Group,
  castMembers: CastMember[],
  model: "man" | "woman",
  [x, y, z, turn]: [number, number, number, number],
  pose: "idle" | "sitting",
  direct: (actor: Actor) => Performance,
) {
  const actor = townActor(kit, model, pose);
  if (!actor) {
    person(kit, stage, x, z, turn, pose === "sitting").position.y = y;
    return;
  }
  actor.group.position.set(x, y, z);
  actor.group.rotation.y = turn;
  stage.add(actor.group);
  if (pose === "idle") kit.shadow(actor.group);
  const perform = direct(actor);
  actor.group.traverse((node) => {
    if (node instanceof Mesh) node.userData.keep = true;
  });
  castMembers.push({
    group: actor.group,
    perform(time) {
      actor.sample(time);
      perform(time);
    },
  });
}

/** A chair centred under the seated rig, with its back facing away from the lesson, standing on `y`. */
function audienceChair(kit: Kit, g: Group, x: number, z: number, turn: number, y = 0, frameColor = 0x48535d, seatColor = 0x71859a) {
  const chair = new Group();
  chair.position.set(x - Math.sin(turn) * 0.19, y, z - Math.cos(turn) * 0.19);
  chair.rotation.y = turn;
  g.add(chair);
  const frame = kit.solid(frameColor);
  const seat = kit.solid(seatColor);
  box(chair, seat, 0, 0, 0.64, 0.61, 0.09, 0.41);
  box(chair, seat, 0, -0.27, 0.64, 0.08, 0.38, 0.51);
  for (const dx of [-0.23, 0.23]) {
    for (const dz of [-0.24, 0.24]) box(chair, frame, dx, dz, 0.065, 0.065, 0.45);
    box(chair, frame, dx, -0.27, 0.065, 0.065, 0.57, 0.24);
  }
}

/** A posed figure on a chair placed for a seated actor at (x, z), its feet on `y`. */
function sitter(kit: Kit, g: Group, x: number, y: number, z: number, turn: number) {
  person(kit, g, x, z, turn, true).position.y = y;
}

/**
 * A flat picture `w` × `h`, its middle at (x, y, z), facing +z: lit by the
 * time of day, or always lit (`glowing`, a screen).
 */
function picture(kit: Kit, g: Object3D, map: Texture, x: number, y: number, z: number, w: number, h: number, glowing = false) {
  const mesh = new Mesh(new PlaneGeometry(w, h), glowing ? kit.screen(map) : kit.track(new MeshLambertMaterial({ map })));
  mesh.position.set(x, y, z);
  g.add(mesh);
  return mesh;
}

/** An open laptop on a table at height `y`, its screen facing (sin turn, cos turn), where its user sits. */
function laptop(kit: Kit, g: Object3D, x: number, y: number, z: number, turn: number) {
  const group = new Group();
  group.position.set(x, y, z);
  group.rotation.y = turn;
  const body = kit.solid(0xb9bec6);
  box(group, body, 0, 0, 0.42, 0.3, 0.025);
  box(group, body, 0, -0.15, 0.42, 0.02, 0.28, 0.02);
  box(group, kit.lit(0x2c3e5c, 0x7cc4ff, 1.3), 0, -0.135, 0.38, 0.01, 0.24, 0.04);
  g.add(group);
}

/** A potted plant about 1.4 tall, standing on `y`. */
function plant(kit: Kit, g: Group, x: number, z: number, y = 0) {
  const height = kit.models?.size("pottedPlant").h;
  const model = height ? kit.model(g, "pottedPlant", x, z, 1.4 / height, kit.random() * 6, undefined, y) : undefined;
  if (model) return;
  put(g, POST, kit.solid(0x2f3338), x, y, z, 0.5, 0.5, 0.5);
  put(g, CROWN, kit.solid(0x4f8c45), x, y + 0.45, z, 0.9, 0.9, 0.9, kit.random() * 3);
}

function applaud(actor: Actor, time: number, strength: number) {
  const apart = 0.05 + 0.14 * (0.5 + 0.5 * Math.cos(time * 15));
  actor.reach("R", -apart, 1.04, 0.25, strength);
  actor.reach("L", apart, 1.04, 0.25, strength);
}

/**
 * Merges every plain mesh under `group` that shares a material into one, so a
 * landmark of a few hundred parts draws in a few calls. Meshes marked
 * `userData.keep` stay as they are.
 */
function bake(group: Group) {
  group.updateMatrixWorld(true);
  const inverse = group.matrixWorld.clone().invert();
  const byMaterial = new Map<Material, BufferGeometry[]>();
  const merged: Mesh[] = [];
  group.traverse((node) => {
    if (!(node instanceof Mesh) || node instanceof SkinnedMesh || node.userData.keep || Array.isArray(node.material)) return;
    // Some shapes are indexed and some not: unindex them all so they merge.
    const source = node.geometry.index ? node.geometry.toNonIndexed() : node.geometry.clone();
    const geometry = source.applyMatrix4(node.matrixWorld.clone().premultiply(inverse));
    // Vertex-coloured materials (the built trees, `foliage.ts`) keep their colours.
    const keep = node.material.vertexColors ? ["position", "normal", "uv", "color"] : ["position", "normal", "uv"];
    for (const name of Object.keys(geometry.attributes)) {
      if (!keep.includes(name)) geometry.deleteAttribute(name);
    }
    const list = byMaterial.get(node.material) ?? [];
    list.push(geometry);
    byMaterial.set(node.material, list);
    merged.push(node);
  });
  for (const mesh of merged) mesh.removeFromParent();
  // Empty groups left behind are harmless; drop the figures' now-empty groups anyway.
  const empty = (node: Object3D): boolean => node.children.every(empty) && !(node instanceof Mesh);
  for (const child of [...group.children]) {
    if (empty(child)) child.removeFromParent();
  }
  for (const [material, geometries] of byMaterial) {
    const geometry = mergeGeometries(geometries);
    for (const part of geometries) part.dispose();
    if (geometry) group.add(new Mesh(geometry, material));
  }
}

// ── The landmarks ─────────────────────────────────────────

function home(kit: Kit, g: Group, anchor: Object3D, signFont: string, landmark: { sign?: PlaceSign }) {
  // Home in Takeo: a two-storey brick house with an open garage and a tiled roof.
  box(g, kit.solid(0xd8d2c4), 0, -8, 16, 12, 0.05);
  const brick = kit.facade("#b5583a", 1, 1, 0.55);
  const wing = (10 - HOME_GARAGE.opening) / 2;
  for (const side of [-1, 1]) {
    box(g, brick, side * (5 - wing / 2), -11, wing, 7, 3.1);
  }
  box(g, kit.solid(0x785242), 0, -14.35, HOME_GARAGE.opening, 0.3, 3.1);
  box(g, kit.facade("#b5583a", 4, 1, 0.6), 0, -11, 10, 7, 3.3, 3.1);
  box(g, kit.solid(0xf1e6d2), 0, -11, 10.3, 7.3, 0.3, 3.1);
  put(g, PYRAMID, kit.solid(0x8a3b2a), 0, 6.4, -11, 12, 2.6, 8.6);
  // A balcony over the porch, on white columns.
  box(g, kit.solid(0xf1e6d2), 0, -6.6, 5, 1.8, 0.25, 3.1);
  box(g, kit.solid(0xf4f4f4), 0, -5.8, 5, 0.12, 0.9, 3.35);
  for (const x of [-2.3, 2.3]) put(g, POST, kit.solid(0xf4f4f4), x, 0, -5.9, 0.3, 3.1, 0.3);
  box(g, kit.solid(0x4d545c), 0, HOME_GARAGE.front, HOME_GARAGE.opening, 0.15, 0.24, 2.86);
  const drivewayStart = -14;
  box(g, kit.solid(0x9aa0a6), 0, (drivewayStart + PAVEMENT) / 2, 3.8, PAVEMENT - drivewayStart, 0.025, 0.041);
  // The front wall leaves the driveway open between its posts.
  const wall = kit.solid(0xe9dcc8);
  box(g, wall, -5.25, -1.3, 5.5, 0.3, 1.5);
  box(g, wall, 5.25, -1.3, 5.5, 0.3, 1.5);
  for (const x of [-7.9, 7.9]) box(g, wall, x, -8, 0.3, 13.4, 1.5);
  for (const x of [-2.5, 2.5]) box(g, kit.solid(0xf1e6d2), x, -1.3, 0.6, 0.6, 2);
  tree(kit, g, -5.5, -4.5, 0.8);
  for (const [x, z, s] of [[-7, -16, 1], [7.5, -15.5, 1.1]] as const) palm(kit, g, x, z, s);
  landmark.sign = placeSign(kit, g, "home", signFont, 10.8, -0.6);
  lampPost(kit, g, 2.5, -1.3, 2.2);
  lampPost(kit, g, -2.5, -1.3, 2.2);
  anchor.position.set(0, 8, -11);
  return 16;
}
/**
 * CADT's Innovation Center, after the photo on its card: grey floors banded
 * in dark grey with ribbon windows, its name on a dark box across the top
 * floor, a planter ledge with vines hanging down the front, a glass wing on
 * the left under a wide white roof, white Khmer lattice screens on the
 * ground floor, open columns on the right and wide steps up to it, with
 * wooden edges, where students sit.
 */
function school(kit: Kit, g: Group, anchor: Object3D, sans: string) {
  const grey = kit.solid(0xc7cacd);
  const band = kit.solid(0x585d64);
  const frame = kit.solid(0x3e434a);
  const glass = kit.lit(0x617d90, 0xffe2a8, 0.9);
  const teal = kit.lit(0x9ccfce, 0xffe2a8, 0.8);
  const white = kit.solid(0xf3f3f0);
  const vine = kit.solid(0x5d9a3c);
  box(g, kit.solid(0xd3d0c8), 0, -7, 30, 14, 0.06);

  // The main block: four floors, x -5 … 13.
  box(g, grey, 4, -17.5, 18, 7, 7.5, 3);
  box(g, kit.solid(0x5d6167), 4, -18.2, 18, 5.6, 3);
  box(g, glass, 1, -15.3, 12, 0.2, 3);
  for (let x = -4.5; x < 7; x += 1.5) box(g, frame, x, -15.15, 0.12, 0.12, 3);
  for (const x of [7.6, 10.3, 12.9]) box(g, grey, x, -14.4, 0.5, 0.5, 3);
  for (let f = 0; f < 3; f++) {
    const y = 3 + f * 2.5;
    box(g, band, 4, -13.85, 18.2, 0.3, 0.75, y);
    box(g, glass, 4, -13.92, 17.6, 0.16, 1.55, y + 0.82);
    for (let i = 0; i <= 12; i++) box(g, band, -4.8 + (i * 17.6) / 12, -13.86, 0.1, 0.2, 1.68, y + 0.82);
  }
  box(g, band, 4, -17.5, 18.3, 7.3, 0.35, 10.5);
  // Its name on the dark box across the top floor, windows under it.
  box(g, frame, 6.5, -13.5, 11, 1.8, 2.6, 8.1);
  box(g, glass, 6.5, -12.55, 10.2, 0.1, 0.95, 8.35);
  picture(kit, g, kit.letters(wordmarkTexture("innovation center", sans, { ground: "#3e434a", ink: "#f4f4f2", width: 768, height: 96 })), 6.5, 9.9, -12.56, 9.6, 1.2);

  // The glass wing on the left under its wide white roof, lattice screens below.
  box(g, frame, -9.5, -17.8, 9, 6.4, 9);
  box(g, teal, -9.5, -14.45, 8.6, 0.3, 5.4, 3.3);
  for (let i = 0; i <= 6; i++) box(g, frame, -13.8 + i * 1.43, -14.25, 0.12, 0.2, 5.7, 3.3);
  box(g, frame, -9.5, -14.25, 8.5, 0.18, 0.12, 6);
  box(g, frame, -9.5, -14.2, 9, 0.8, 0.35, 3);
  box(g, glass, -9.5, -14.5, 9, 0.2, 3);
  const lattice = kit.track(new MeshLambertMaterial({ map: latticeTexture() }));
  for (const x of [-13, -10.8, -8.6, -6.4]) box(g, lattice, x, -13.7, 2, 0.1, 2.85, 0.08);
  box(g, frame, -9.6, -16.4, 10.8, 10, 0.2, 9);
  box(g, white, -9.6, -16.5, 10.8, 10.4, 0.5, 9.2);

  // The planter ledge over the ground floor, shrubs on it and vines hanging down.
  box(g, kit.solid(0x9da2a7), 3, -13.35, 20, 1.3, 0.5, 2.6);
  for (let x = -6.6; x < 12.8; x += 0.9) put(g, CROWN, kit.solid(0x4f8c45), x, 2.95, -13.3, 0.9, 0.7, 0.9, kit.random() * 3);
  for (let x = -6.8; x < 12.8; x += 0.3) {
    const length = 0.5 + kit.random() * 2;
    box(g, vine, x, -12.64, 0.13, 0.06, length, 2.6 - length);
  }
  for (let x = -4.8; x < 12.8; x += 0.42) {
    if (kit.random() < 0.4) continue;
    const length = 0.4 + kit.random() * 1.4;
    box(g, vine, x, -13.64, 0.12, 0.06, length, 5.5 - length);
  }

  // Wide steps up to it, wooden along each edge, a few students sitting on them.
  const tops: number[] = [];
  for (let i = 0; i < 4; i++) {
    const front = -6 - i * 1.7;
    const back = i === 3 ? -13.3 : front - 1.7;
    const top = 0.35 * (i + 1);
    tops.push(top);
    box(g, kit.solid(0xc3c6c9), -5, (front + back) / 2, 16, front - back, top);
    box(g, kit.solid(0xc8834e), -5, front - 0.25, 16, 0.4, 0.04, top);
  }
  for (const [x, step] of [[-9.5, 1], [-8.6, 1], [-1.5, 2]] as const) sitter(kit, g, x, tops[step - 1]! - 0.1, -6 - step * 1.7 - 0.1, 0);

  // CADT's name by the road.
  box(g, white, 9, -2.2, 6, 0.7, 1.3);
  picture(kit, g, kit.letters(wordmarkTexture("CADT", sans, { ground: "#f3f3f0", ink: "#1d2b5c", weight: 800, width: 384, height: 96, size: 0.72 })), 9, 0.68, -1.82, 5.4, 1.1);
  tree(kit, g, -13, -4, 1);
  tree(kit, g, 14, -9, 1.1);
  tree(kit, g, 3.6, -3.2, 0.8);
  lampPost(kit, g, -2, -4.2, 2.6);
  lampPost(kit, g, 14, -13, 2.6);
  anchor.position.set(0, 14.5, -16);
  return 22;
}

/**
 * NGEP's tutoring: the classroom where I taught JavaScript, its slide on the
 * screen, and beside it the hall where my team (five boys and a girl)
 * presented KOMPLEX from the stage to rows of seats rising to the back.
 * Both roofless, so they show from above.
 */
function tutor(kit: Kit, g: Group, anchor: Object3D, fonts: { sans: string; mono: string }, castMembers: CastMember[]) {
  const wall = kit.solid(0xe8eef5);
  box(g, kit.solid(0xc89b6a), -8.5, -10, 12, 9, 0.15);
  box(g, wall, -8.5, -14.35, 12, 0.3, 3.15, 0.15);
  box(g, wall, -14.35, -10, 0.3, 8.4, 0.85, 0.15);
  box(g, wall, -2.65, -10, 0.3, 8.4, 1.4, 0.15);
  box(g, wall, -11.5, -5.65, 6, 0.3, 0.65, 0.15);
  box(g, wall, -4, -5.65, 3, 0.3, 0.65, 0.15);
  // The projector screen with the lesson.
  box(g, kit.solid(0x2a2f38), -8.5, -14.17, 5, 0.06, 2.95, 0.33);
  picture(kit, g, kit.letters(jsSlideTexture(fonts.sans, fonts.mono)), -8.5, 1.8, -14.1, 4.8, 2.7, true);
  // The teacher's desk and laptop.
  box(g, kit.solid(0x7a5a3c), -12.6, -12.6, 1.5, 0.7, 0.8, 0.15);
  laptop(kit, g, -12.6, 0.95, -12.6, 0.4);
  cast(kit, g, castMembers, "man", [-11.4, 0.15, -13.2, 0.35], "idle", (actor) => (time) => {
    const point = gesture(time + 0.8, 6.5, 2.2);
    actor.group.rotation.y = 0.35 + 1.45 * point;
    actor.reach("R", -0.25, 1.55, 0.55, point);
    actor.reach("L", 0.32, 1.15, 0.42, gesture(time + 3.9, 5.2) * (1 - point));
    actor.head(0.04, 0.3 * Math.sin(time * 0.7) * (1 - point));
  });
  const timber = kit.solid(0xbd8e64);
  const metal = kit.solid(0x626971);
  const paper = kit.solid(0xf3efdc);
  for (const [column, x] of [-12, -8.5, -5].entries()) {
    for (const [row, z] of [-10.4, -8.25].entries()) {
      box(g, timber, x, z, 1.54, 0.76, 0.11, 0.74);
      for (const side of [-1, 1]) box(g, metal, x + side * 0.63, z, 0.08, 0.55, 0.6, 0.15);
      box(g, timber, x, z + 0.69, 0.65, 0.55, 0.07, 0.55);
      box(g, metal, x, z + 0.7, 0.53, 0.48, 0.4, 0.15);
      box(g, timber, x, z + 0.94, 0.65, 0.08, 0.42, 0.6);
      if (row === 1 && column === 1) {
        laptop(kit, g, x, 0.85, z + 0.05, Math.PI);
      } else {
        box(g, paper, x + 0.15, z + 0.23, 0.39, 0.24, 0.025, 0.85, -0.13);
      }
      if (row === 0 && column !== 2) {
        cast(kit, g, castMembers, column === 0 ? "woman" : "man", [x, 0.15, z + 0.44, Math.PI], "sitting", (actor) => {
          const pen = new Group();
          box(pen, kit.solid(0x2f5276), 0, -0.02, 0.05, 0.035, 0.16, Math.PI / 7);
          actor.group.add(pen);
          return (time) => {
            const t = time + column * 2.1 + 1.2;
            const writing = gesture(t, 7.2, 2.6);
            actor.head(0.23 * writing, 0.04 * Math.sin(t));
            actor.reach("R", -0.15 + Math.sin(t * 5.4) * 0.09, 0.75, 0.23 + Math.sin(t * 3) * 0.025, 0.63 + 0.37 * writing);
            actor.hold(pen, "R");
          };
        });
      } else if (row === 1 && column === 2) {
        cast(kit, g, castMembers, "woman", [x, 0.15, z + 0.44, Math.PI + 0.17], "sitting", (actor) => (time) => {
          const raised = gesture(time + 1.5, 7.6, 1.75);
          actor.reach("R", -0.3, 1.67, -0.15, raised);
          actor.head(-raised * 0.1, 0.13);
        });
      } else {
        sitter(kit, g, x, 0.15, z + 0.44, Math.PI);
      }
    }
  }

  // The hall: a stage with the screen, and rows of seats rising to the back.
  const hallWall = kit.solid(0xe4e1da);
  box(g, kit.solid(0x46506a), 7.6, -9.6, 14.2, 13.2, 0.15);
  box(g, hallWall, 7.6, -16.05, 14.2, 0.3, 5.65, 0.15);
  for (const x of [0.65, 14.55]) box(g, hallWall, x, -9.6, 0.3, 12.6, 1.15, 0.15);
  box(g, hallWall, 3.55, -3.15, 6.1, 0.3, 0.75, 0.15);
  box(g, hallWall, 11.65, -3.15, 6.1, 0.3, 0.75, 0.15);
  box(g, kit.solid(0x2b3550), 7.6, -14.1, 13.6, 3.6, 0.65);
  box(g, kit.lit(0x52c2ff, 0x52c2ff, 1.5), 7.6, -12.27, 13.6, 0.08, 0.12, 0.35);
  box(g, kit.solid(0x1d2433), 7.6, -15.82, 8.6, 0.16, 5, 0.95);
  picture(kit, g, kit.letters(pitchSlideTexture(fonts.sans)), 7.6, 3.45, -15.7, 8.2, 4.61, true);
  for (const x of [1.4, 13.8]) {
    put(g, POST, kit.solid(0x3b4250), x, 0.65, -15.4, 0.2, 5, 0.2);
    put(g, BALL, kit.lit(0xfff3d6, 0xfff0c8, 2.5), x, 5.5, -15, 0.5, 0.5, 0.5);
  }
  // The team on stage, me with the microphone.
  const team = ["man", "man", "man", "woman", "man", "man"] as const;
  team.forEach((model, i) => {
    const x = 3 + i * 1.85;
    const turn = (7.6 - x) * 0.05;
    cast(kit, g, castMembers, model, [x, 0.65, -13.4, turn], "idle", (actor) => {
      if (i === 2) {
        const mic = new Group();
        put(mic, POST, kit.solid(0x22262d), 0, -0.05, 0, 0.05, 0.2, 0.05);
        put(mic, BALL, kit.solid(0x50565f), 0, 0.15, 0, 0.08, 0.08, 0.08);
        actor.group.add(mic);
        return (time) => {
          actor.reach("R", -0.1, 1.5, 0.22);
          actor.hold(mic, "R");
          actor.reach("L", 0.34 + Math.sin(time * 2.3) * 0.06, 1.2 + Math.sin(time * 1.7) * 0.08, 0.45, gesture(time, 4.6, 1.6));
          actor.head(0.05 * Math.sin(time * 1.3), 0.25 * Math.sin(time * 0.6));
        };
      }
      return (time) => {
        const t = time + i * 1.7;
        if (i === 0 || i === 5) {
          actor.reach("R", -0.06, 1.0, 0.24, 0.85);
          actor.reach("L", 0.06, 1.0, 0.24, 0.85);
        }
        // The others glance at the speaker now and then.
        actor.head(0.04 * Math.sin(t), (x < 6.7 ? -1 : 1) * 0.35 * gesture(t, 7.4, 2));
      };
    });
  });
  // Four rows of seats, each a step higher, the audience facing the stage.
  const empty = new Set(["1:5", "2:3", "3:1", "3:4"]);
  const lively = new Set(["0:1", "0:4", "1:2", "2:0"]);
  for (let row = 0; row < 4; row++) {
    const z = -10.4 + row * 1.7;
    const floor = 0.15 + row * 0.38;
    if (row > 0) {
      const back = z - 0.85;
      const front = row === 3 ? -3.3 : z + 0.85;
      box(g, kit.solid(0x5a6478), 7.6, (back + front) / 2, 13.2, front - back, floor);
      // A light nosing along each step, so the tiers read from above.
      box(g, kit.solid(0xaab3c4), 7.6, back + 0.08, 13.2, 0.16, 0.03, floor);
    }
    for (let i = 0; i < 6; i++) {
      const x = 2.2 + i * 2.05 + (row % 2) * 0.5;
      const turn = Math.PI + (x - 7.6) * 0.03;
      audienceChair(kit, g, x, z, turn, floor);
      const key = `${row}:${i}`;
      if (empty.has(key)) continue;
      if (!lively.has(key)) {
        sitter(kit, g, x, floor, z, turn);
        continue;
      }
      cast(kit, g, castMembers, (row + i) % 2 === 0 ? "man" : "woman", [x, floor, z, turn], "sitting", (actor) => (time) => {
        const t = time + i * 0.17 - row * 0.2 + 0.8;
        const strength = gesture(t, 8.8, 1.4);
        applaud(actor, t, strength);
        actor.head(0.08 * Math.sin(time * 2 + i) - 0.07 * strength, 0.13 * Math.sin(time + row + i));
      });
    }
  }
  kit.pool(g, 7.6, -13.6, 12, "#ffe7b0", 0.7);
  anchor.position.set(0, 8, -10);
  return 17;
}

/**
 * NEXT MAKE: a small office, roofless so it shows from above: six of us
 * with our laptops at four tables, a whiteboard and the task board on the
 * back wall, plants, a sofa by the door and a bookcase.
 */
function office(kit: Kit, g: Group, anchor: Object3D, sans: string, castMembers: CastMember[]) {
  const wall = kit.solid(0xf2f3f5);
  box(g, kit.solid(0xcfd4da), 0, -9.25, 14, 9.5, 0.15);
  box(g, wall, 0, -13.85, 14, 0.3, 2.85, 0.15);
  for (const x of [-6.85, 6.85]) box(g, wall, x, -9.25, 0.3, 8.9, 2.05, 0.15);
  box(g, wall, -3.5, -4.65, 7, 0.3, 0.75, 0.15);
  box(g, wall, 4.3, -4.65, 5.4, 0.3, 0.75, 0.15);
  picture(kit, g, kit.letters(wordmarkTexture("NEXT MAKE", sans, { ground: "#f2f3f5", ink: "#1f2a3a", weight: 700, width: 512, height: 96 })), -0.5, 2.7, -13.67, 2.7, 0.5);
  // The boards: a whiteboard and the task board.
  const frame = kit.solid(0xb8bec6);
  for (const [x, texture] of [[-3.6, whiteboardTexture(sans)], [0.9, taskBoardTexture(sans)]] as const) {
    box(g, frame, x, -13.68, 3.1, 0.04, 1.65, 0.75);
    picture(kit, g, kit.letters(texture), x, 1.575, -13.63, 2.9, 1.45);
  }
  box(g, frame, -3.6, -13.6, 2.7, 0.14, 0.05, 0.78);

  // Four tables, two of us at each of the back ones and one at each front one, all with laptops.
  const top = kit.solid(0xe8dcc6);
  const leg = kit.solid(0x5b6169);
  const tables = [
    { x: -3.2, z: -10.4, seats: [-0.5, 0.5] },
    { x: 1.4, z: -10.4, seats: [-0.5, 0.5] },
    { x: -3.2, z: -7.4, seats: [0] },
    { x: 1.4, z: -7.4, seats: [0] },
  ];
  const people: ("man" | "woman")[] = ["man", "woman", "man", "man", "man", "woman"];
  let i = 0;
  for (const table of tables) {
    box(g, top, table.x, table.z, 1.9, 0.9, 0.05, 0.8);
    for (const dx of [-0.85, 0.85]) {
      for (const dz of [-0.35, 0.35]) box(g, leg, table.x + dx, table.z + dz, 0.06, 0.06, 0.65, 0.15);
    }
    for (const dx of table.seats) {
      const x = table.x + dx;
      const z = table.z - 0.51;
      const seat = i++;
      laptop(kit, g, x, 0.85, table.z - 0.15, Math.PI);
      audienceChair(kit, g, x, z, 0, 0.15, 0x2b2f36, 0x3d4450);
      cast(kit, g, castMembers, people[seat]!, [x, 0.15, z, 0], "sitting", (actor) => (time) => {
        const t = time + seat * 1.3;
        // Typing, and now and then turning to talk to the next table.
        const chat = seat === 1 || seat === 4 ? gesture(t, 9.5, 2.2) : 0;
        const typing = 1 - chat;
        actor.reach("R", -0.15 + Math.sin(t * 9) * 0.025, 0.76, 0.32, typing);
        actor.reach("L", 0.15 + Math.sin(t * 8 + 1) * 0.025, 0.76, 0.32, typing);
        actor.head(0.12 * typing, 0.06 * Math.sin(t * 0.5) + 0.6 * chat);
      });
    }
  }

  // Plants, a sofa by the door, and a bookcase.
  for (const [x, z] of [[-6.2, -13.1], [6.2, -13.1], [6.1, -5.4]] as const) plant(kit, g, x, z, 0.15);
  const orange = kit.solid(0xe8873a);
  box(g, orange, -4.6, -5.4, 2.6, 0.9, 0.42, 0.15);
  box(g, orange, -4.6, -5.0, 2.6, 0.22, 0.85, 0.15);
  box(g, kit.solid(0xdedad2), -4.6, -6.5, 1.2, 0.6, 0.4, 0.15);
  box(g, kit.solid(0x8a6a4a), 4.9, -13.45, 2, 0.5, 2.1, 0.15);
  const books = [0x3d6f9c, 0xc94f3d, 0xf2c14e, 0x5cb87a, 0x9b6fd6];
  for (let shelf = 0; shelf < 3; shelf++) {
    for (let b = 0; b < 5; b++) box(g, kit.solid(books[(b + shelf) % 5]!), 4.2 + b * 0.32, -13.3, 0.24, 0.3, 0.42, 0.5 + shelf * 0.6);
  }
  kit.pool(g, 0, -9.3, 12, "#fff1d6", 0.2);
  tree(kit, g, -10, -8, 1.1);
  tree(kit, g, 10.5, -11, 1.2);
  lampPost(kit, g, 9, -4, 2.4);
  anchor.position.set(0, 6.5, -9);
  return 15;
}

/**
 * NGEP's mentoring: my team round a table with their laptops, me standing
 * at its end giving advice, and turning now and then to the whiteboard,
 * where the app they are building is sketched out.
 */
function mentor(kit: Kit, g: Group, anchor: Object3D, sans: string, castMembers: CastMember[]) {
  box(g, kit.solid(0xd6d0c4), 1, -10, 11, 9, 0.12);
  box(g, kit.solid(0xe9e5dc), 1, -14.35, 11, 0.3, 2.78, 0.12);
  for (const x of [-4.35, 6.35]) box(g, kit.solid(0xe9e5dc), x, -9.85, 0.3, 8.7, 0.88, 0.12);
  box(g, kit.solid(0xb8bec6), 0.8, -14.18, 4, 0.04, 2.1, 0.55);
  picture(kit, g, kit.letters(whiteboardTexture(sans)), 0.8, 1.6, -14.14, 3.8, 1.9);
  box(g, kit.solid(0xb8bec6), 0.8, -14.1, 3.6, 0.14, 0.05, 0.6);

  // The round table.
  const table = { x: 1.4, z: -9.2 };
  put(g, DISC, kit.solid(0xe2d3b8), table.x, 0.8, table.z, 2.6, 0.06, 2.6);
  put(g, POST, kit.solid(0x4a4f57), table.x, 0.12, table.z, 0.16, 0.7, 0.16);
  put(g, DISC, kit.solid(0x4a4f57), table.x, 0.12, table.z, 0.8, 0.04, 0.8);
  const students: [number, "man" | "woman"][] = [[-1, "woman"], [-0.1, "man"], [0.85, "man"], [1.85, "woman"], [2.8, "man"]];
  students.forEach(([angle, model], i) => {
    const x = table.x + Math.sin(angle) * 1.4;
    const z = table.z + Math.cos(angle) * 1.4;
    const turn = angle + Math.PI;
    audienceChair(kit, g, x, z, turn, 0.12);
    laptop(kit, g, table.x + Math.sin(angle) * 0.85, 0.86, table.z + Math.cos(angle) * 0.85, angle);
    cast(kit, g, castMembers, model, [x, 0.12, z, turn], "sitting", (actor) => (time) => {
      const t = time + i * 1.6 + 0.4;
      if (i === 1 || i === 4) {
        // Typing up the advice.
        const typing = 0.7 + 0.3 * gesture(t, 6.1, 2);
        actor.reach("R", -0.14 + Math.sin(t * 9) * 0.025, 0.76, 0.3, typing);
        actor.reach("L", 0.14 + Math.sin(t * 8) * 0.025, 0.76, 0.3, typing);
        actor.head(0.15, 0.05 * Math.sin(t));
      } else if (i === 2) {
        // A question now and then.
        const asking = gesture(t, 9.4, 1.4);
        actor.reach("R", -0.3, 1.62, 0.05, asking);
        actor.head(-0.08 * asking, 0.1 * Math.sin(t * 0.6));
      } else {
        // Listening and nodding.
        actor.head(0.12 * Math.max(0, Math.sin(t * 2.4)) * gesture(t, 5, 1.5), 0.18 * Math.sin(t * 0.5));
      }
    });
  });
  // Me, at the table's end between it and the board.
  cast(kit, g, castMembers, "man", [-0.7, 0.12, -10.2, 1.14], "idle", (actor) => (time) => {
    const board = gesture(time + 4, 11, 2.4);
    const talk = 1 - board;
    actor.group.rotation.y = 1.14 + 1.71 * board;
    actor.reach("R", -0.28, 1.62, 0.55, board);
    actor.reach("R", -0.3 + Math.sin(time * 2.1) * 0.08, 1.15 + Math.sin(time * 1.6) * 0.08, 0.42, gesture(time, 3.4, 1.2) * talk);
    actor.reach("L", 0.3 + Math.sin(time * 1.8) * 0.08, 1.12 + Math.sin(time * 2.3) * 0.07, 0.42, gesture(time + 1.7, 3.4, 1.2) * talk);
    actor.head(0.06 * Math.sin(time * 1.4), 0.3 * Math.sin(time * 0.55) * talk);
  });
  plant(kit, g, -3.6, -13.6, 0.12);
  plant(kit, g, 5.6, -13.6, 0.12);
  plant(kit, g, 5.6, -6, 0.12);

  // A library behind.
  box(g, kit.facade("#e6dccb", 10, 2), 0, -22, 18, 6, 4.6);
  box(g, kit.solid(0x7a8394), 0, -22, 18.6, 6.6, 0.4, 4.6);
  tree(kit, g, -11, -14, 1.4);
  tree(kit, g, 11, -13, 1.3);
  tree(kit, g, -9.5, -4, 1);
  lampPost(kit, g, -8.5, -6, 2.6);
  lampPost(kit, g, 9.5, -6, 2.6);
  anchor.position.set(0, 7, -10);
  return 25;
}

function party(kit: Kit, g: Group, anchor: Object3D, castMembers: CastMember[]) {
  // A roofless office with a pizza party round the long table.
  const wall = kit.solid(0xf0f2f5);
  box(g, kit.solid(0xbab2a5), 0, -10, 18, 12, 0.15);
  box(g, wall, 0, -15.85, 18, 0.3, 2.45, 0.15);
  box(g, wall, -8.85, -10, 0.3, 11.4, 2.45, 0.15);
  box(g, wall, 8.85, -10, 0.3, 11.4, 2.45, 0.15);
  box(g, wall, -5.5, -4.15, 7, 0.3, 0.75, 0.15);
  box(g, wall, 5.5, -4.15, 7, 0.3, 0.75, 0.15);
  // Desks with monitors along the back wall.
  for (const x of [-6, -2, 2, 6]) {
    if (kit.model(g, "desk", x, -14.9, 2.4)) {
      kit.model(g, "computerScreen", x, -15.1, 2.4, 0, undefined, 0.92);
      continue;
    }
    box(g, kit.solid(0xffffff), x, -14.7, 3, 1.2, 0.75);
    box(g, kit.lit(0x24324a, 0x52c2ff, 1.2), x, -15, 1.1, 0.08, 0.7, 0.85);
  }
  // The table, the pizzas and the team round it.
  const tableHeight = 1.04;
  box(g, kit.solid(0xb88a5a), 0, -10, 8.8, 2, 0.13, tableHeight - 0.13);
  for (const x of [-4, 4]) {
    for (const z of [-10.8, -9.2]) box(g, kit.solid(0x736453), x, z, 0.16, 0.16, 0.76, 0.15);
  }
  const soda = (parent: Object3D, x: number, y: number, z: number) => {
    const height = kit.models?.size("soda-can").h;
    if (height && kit.model(parent, "soda-can", x, z, 0.16 / height, 0, undefined, y)) return;
    put(parent, DISC, kit.solid(0x416c8b), x, y, z, 0.105, 0.16, 0.105);
  };
  for (let i = 0; i < 5; i++) {
    const x = -3.3 + i * 1.65;
    const z = -10 + (i % 2 ? 0.35 : -0.35);
    const key = i % 2 ? "pizza-box" : "pizza";
    const size = kit.models?.size(key);
    const width = size && Math.max(size.w, size.d);
    if (width && kit.model(g, key, x, z, (key === "pizza-box" ? 0.52 : 0.49) / width, i * 0.22, undefined, tableHeight)) continue;
    box(g, kit.solid(0xd9b98a), x, z, 0.54, 0.54, 0.04, tableHeight);
    put(g, DISC, kit.solid(0xf2b44e), x, tableHeight + 0.04, z, 0.47, 0.025, 0.47);
    for (let p = 0; p < 4; p++) {
      const a = p * 1.7 + i;
      put(g, DISC, kit.solid(0xc8352e), x + Math.cos(a) * 0.11, tableHeight + 0.065, z + Math.sin(a) * 0.11, 0.066, 0.015, 0.066);
    }
  }
  for (const [x, z] of [[-3.1, -9.3], [-0.3, -10.65], [2.15, -9.35]] as const) soda(g, x, tableHeight, z);
  for (const [x, z] of [[-3.5, -10.6], [-1.3, -9.3], [0.5, -10.7], [2.6, -9.3]] as const)
    put(g, DISC, kit.solid(0xeae4d6), x, tableHeight + 0.005, z, 0.28, 0.023, 0.28);

  cast(kit, g, castMembers, "woman", [-2.65, 0.15, -11.45, 0.2], "idle", (actor) => {
    const slice = new Group();
    const crust = new Mesh(new CylinderGeometry(0.19, 0.19, 0.036, 10, 1, false, -0.47, 0.94), kit.solid(0xce8b50));
    crust.position.z = -0.08;
    const cheese = new Mesh(new CircleGeometry(0.174, 10, -0.47 - Math.PI / 2, 0.94).rotateX(-Math.PI / 2), kit.solid(0xf2c366));
    cheese.position.set(0, 0.02, -0.08);
    slice.add(crust, cheese);
    put(slice, DISC, kit.solid(0xb94334), 0, 0.022, 0.043, 0.05, 0.01, 0.05);
    actor.group.add(slice);
    return (time) => {
      const bite = gesture(time + 1.15, 6.8, 0.45);
      actor.reach("R", -0.28 + 0.22 * bite, 1.03 + 0.47 * bite, 0.44 - 0.1 * bite);
      actor.head(0.12 * bite, 0.22 * (1 - bite));
      actor.hold(slice, "R");
      slice.rotation.x = -0.21 - 0.48 * bite;
    };
  });
  cast(kit, g, castMembers, "man", [1.4, 0.15, -11.48, -0.32], "idle", (actor) => {
    const drink = new Group();
    soda(drink, 0, -0.065, 0);
    actor.group.add(drink);
    return (time) => {
      const sip = gesture(time + 0.42, 8.4, 0.5);
      actor.reach("L", 0.28 - 0.22 * sip, 1.03 + 0.36 * sip, 0.39 - 0.08 * sip);
      actor.head(-0.1 * sip, -0.27 * (1 - sip));
      actor.hold(drink, "L");
      drink.rotation.x = -0.55 * sip;
    };
  });
  for (const [i, x, z, turn] of [[0, 4.9, -11.2, -0.85], [1, 5.55, -9.4, -2.75], [2, -1.45, -8.45, 2.85]] as const) {
    cast(kit, g, castMembers, i === 1 ? "woman" : "man", [x, 0.15, z, turn], "idle", (actor) => (time) => {
      const t = time + i * 2.6 + 0.75;
      const talking = gesture(t, 6.6, 1.3);
      actor.head(0.1 * Math.sin(2.1 * t), 0.12 * Math.sin(t * 0.7));
      actor.reach("R", -0.34 + Math.sin(t * 4.1) * 0.12, 1.2 + Math.sin(t * 2.8) * 0.1, 0.47, talking);
    });
  }
  person(kit, g, -4.55, -10.9, 0.9).position.y = 0.15;
  person(kit, g, 2.4, -8.6, Math.PI + 0.32).position.y = 0.15;
  // Balloons in the corners.
  const colors = [0xe0644f, 0xf2c14e, 0x52c2ff, 0x9b6fd6, 0x5cb87a, 0xf08fb3];
  let balloon = 0;
  for (const [cx, cz] of [[-7.6, -14.6], [7.6, -14.6], [-7.6, -5.4], [7.6, -5.4]] as const) {
    for (let b = 0; b < 3; b++) {
      const x = cx + (b - 1) * 0.45;
      const y = 2.3 + (b % 2) * 0.5;
      put(g, POST, kit.solid(0xdddddd), x, 0.15, cz, 0.02, y - 0.15, 0.02);
      put(g, BALL, kit.solid(colors[balloon++ % colors.length]!), x, y, cz, 0.6, 0.72, 0.6);
    }
  }
  // String lights across the room, warm at night.
  const bulb = kit.lit(0xfff1c8, 0xffc66e, 3);
  const cord = kit.solid(0x696253);
  const step = 17.4 / 16;
  for (const z of [-13, -7]) {
    let priorY = 2.89;
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      const x = -8.7 + t * 17.4;
      const y = 2.7 - Math.sin(Math.PI * t) * 0.8;
      const cordY = y + 0.19;
      put(g, BALL, bulb, x, y, z, 0.22, 0.22, 0.22);
      if (i > 0) {
        const rise = cordY - priorY;
        const cable = box(g, cord, x - step / 2, z, Math.hypot(step, rise), 0.027, 0.027, (priorY + cordY) / 2);
        cable.rotation.z = Math.atan2(rise, step);
      }
      priorY = cordY;
    }
  }
  kit.pool(g, 0, -10, 16, "#ffcf8a", 0.2);
  tree(kit, g, -12, -6, 1.1);
  tree(kit, g, 12, -13, 1.2);
  anchor.position.set(0, 6.5, -10);
  return 17;
}

/** Builds the landmark of `kind`. */
export function buildLandmark(kind: LandmarkKind, kit: Kit, fonts: { sans: string; mono: string }): Landmark {
  const group = new Group();
  const anchor = new Object3D();
  const extras: { sign?: PlaceSign } = {};
  const castMembers: CastMember[] = [];
  let depth: number;
  switch (kind) {
    case "home":
      depth = home(kit, group, anchor, fonts.sans, extras);
      break;
    case "school":
      depth = school(kit, group, anchor, fonts.sans);
      break;
    case "tutor":
      depth = tutor(kit, group, anchor, fonts, castMembers);
      break;
    case "office":
      depth = office(kit, group, anchor, fonts.sans, castMembers);
      break;
    case "mentor":
      depth = mentor(kit, group, anchor, fonts.sans, castMembers);
      break;
    case "party":
      depth = party(kit, group, anchor, castMembers);
      break;
  }
  // The sign is renamed later, so it stays out of the merge.
  if (extras.sign) extras.sign.group.removeFromParent();
  bake(group);
  if (extras.sign) group.add(extras.sign.group);
  group.add(anchor);
  let lastSample: number | undefined | null = null;
  const animate = castMembers.length ? (time?: number) => {
    if (lastSample === time) return;
    lastSample = time;
    for (const { group, perform } of castMembers) {
      group.visible = time !== undefined;
      if (time !== undefined) perform(time);
    }
  } : undefined;
  return { group, anchor, depth, sign: extras.sign, animate };
}

/** The unit shapes, for the map's instanced houses, trees and lamps. */
export const SHAPES = { BOX, CROWN, POST, PYRAMID };

