import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DoubleSide,
  Euler,
  Float32BufferAttribute,
  IcosahedronGeometry,
  Matrix4,
  MeshLambertMaterial,
  PlaneGeometry,
  Quaternion,
  SRGBColorSpace,
  Vector3,
  type Material,
  type WebGLProgramParametersWithUniforms,
  type WebGLRenderer,
} from "three";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { seeded } from "./townLayout";

/**
 * The experience map's grass and trees, in a few looks to compare. On the dev
 * server `?ground=` and `?trees=` pick them (e.g. `?ground=meadow&trees=canopy`);
 * otherwise the defaults below.
 *
 * Ground: `flat` one green; `patchy` the same plane shaded with soft patches,
 * dry spots and speckle in its shader (no extra geometry), and rows in the
 * paddies; `meadow` patchy plus instanced grass tufts along the road; `lush`
 * denser, taller tufts with flowers.
 *
 * Trees: `kenney` the packed models; `canopy` wide tropical crowns of faceted
 * clumps (rain tree, mango); `round` soft, smooth-shaded balls; `leafy`
 * crossed leaf cards round a branching trunk, the most natural from afar.
 */
export const GROUND_STYLES = ["flat", "patchy", "meadow", "lush"] as const;
export const TREE_STYLES = ["kenney", "canopy", "round", "leafy"] as const;
export type GroundStyle = (typeof GROUND_STYLES)[number];
export type TreeStyle = (typeof TREE_STYLES)[number];
export interface Looks {
  ground: GroundStyle;
  trees: TreeStyle;
}

const DEFAULT_LOOKS: Looks = { ground: "flat", trees: "kenney" };

export function chosenLooks(): Looks {
  if (process.env.NODE_ENV === "production" || typeof location === "undefined") return DEFAULT_LOOKS;
  const params = new URLSearchParams(location.search);
  const pick = <T extends string>(list: readonly T[], value: string | null, fallback: T) =>
    list.includes(value as T) ? (value as T) : fallback;
  return {
    ground: pick(GROUND_STYLES, params.get("ground"), DEFAULT_LOOKS.ground),
    trees: pick(TREE_STYLES, params.get("trees"), DEFAULT_LOOKS.trees),
  };
}

// ---------------------------------------------------------------- ground

const NOISE = /* glsl */ `
  varying vec3 vGroundPos;
  varying vec2 vPlot;
  float groundHash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  float groundNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(groundHash(i), groundHash(i + vec2(1.0, 0.0)), u.x),
               mix(groundHash(i + vec2(0.0, 1.0)), groundHash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
`;

/**
 * Shades `material` (already `Kit.track`ed) as grass or rice paddies: soft
 * light and dark patches at two scales, a few dry yellow spots, fine speckle
 * up close, and for paddies, rows of rice across each plot. All in the
 * fragment shader, from the world position: no texture, no extra geometry.
 */
export function shadeGround(material: MeshLambertMaterial, kind: "grass" | "paddy") {
  const fade = material.onBeforeCompile;
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms, renderer: WebGLRenderer) => {
    fade.call(material, shader, renderer);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vGroundPos;\nvarying vec2 vPlot;`)
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        vec4 groundWorld = vec4(transformed, 1.0);
        vPlot = transformed.xz;
        #ifdef USE_INSTANCING
          groundWorld = instanceMatrix * groundWorld;
          vPlot *= vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[2].xyz));
        #endif
        vGroundPos = (modelMatrix * groundWorld).xyz;`,
      );
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>\n${NOISE}`).replace(
      "#include <color_fragment>",
      `#include <color_fragment>
      {
        vec2 p = vGroundPos.xz;
        float broad = groundNoise(p * 0.03);
        float mid = groundNoise(p * 0.12 + 17.0);
        float fine = groundNoise(p * 1.3 + 3.0);
        vec3 c = diffuseColor.rgb;
        ${
          kind === "grass"
            ? `c *= mix(0.8, 1.14, broad * 0.6 + mid * 0.4);
               c = mix(c, c * vec3(1.32, 1.14, 0.62), smoothstep(0.66, 0.86, groundNoise(p * 0.05 + 41.0)) * 0.8);
               c = mix(c, c * vec3(0.78, 0.9, 0.78), smoothstep(0.6, 0.9, mid) * 0.5);
               c *= 0.93 + 0.14 * fine;`
            : `float green = step(diffuseColor.r, diffuseColor.g);
               float row = abs(fract(vPlot.y / 0.7) - 0.5) * 2.0;
               c *= mix(1.0, mix(0.72, 1.08, smoothstep(0.25, 0.6, row)), green);
               c *= 0.9 + 0.16 * mid;
               c *= 0.95 + 0.1 * fine;`
        }
        diffuseColor.rgb = c;
      }`,
    );
  };
  material.customProgramCacheKey = () => `ground-${kind}`;
  return material;
}

/**
 * One grass tuft: `blades` thin bent blades fanned round its centre, about 1
 * tall and 0.6 across, darker at the root. Its normals point up, so it lights
 * like the ground it stands on. With `flower`, a few blades carry a bloom.
 */
export function tuftGeometry(seed: number, blades: number, flower?: Color): BufferGeometry {
  const random = seeded(seed);
  const positions: number[] = [];
  const colors: number[] = [];
  const root = new Color(0x4f7a37);
  const tip = new Color(0xb9d77a);
  const push = (x: number, y: number, z: number, c: Color) => {
    positions.push(x, y, z);
    colors.push(c.r, c.g, c.b);
  };
  const mid = new Color();
  for (let i = 0; i < blades; i++) {
    const angle = (i / blades) * Math.PI * 2 + random() * 0.8;
    const lean = 0.15 + random() * 0.35;
    const height = 0.6 + random() * 0.4;
    const width = 0.07 + random() * 0.05;
    const ox = Math.cos(angle) * 0.08;
    const oz = Math.sin(angle) * 0.08;
    // Across the blade, square to its lean.
    const sx = -Math.sin(angle) * width;
    const sz = Math.cos(angle) * width;
    const bendX = ox + Math.cos(angle) * lean * 0.45;
    const bendZ = oz + Math.sin(angle) * lean * 0.45;
    const tipX = ox + Math.cos(angle) * lean;
    const tipZ = oz + Math.sin(angle) * lean;
    mid.copy(root).lerp(tip, 0.55);
    const top = flower && i % 2 === 0 ? flower : tip;
    // Two quads tapering into a tip: root, bend, tip.
    push(ox - sx, 0, oz - sz, root);
    push(ox + sx, 0, oz + sz, root);
    push(bendX + sx * 0.7, height * 0.55, bendZ + sz * 0.7, mid);
    push(ox - sx, 0, oz - sz, root);
    push(bendX + sx * 0.7, height * 0.55, bendZ + sz * 0.7, mid);
    push(bendX - sx * 0.7, height * 0.55, bendZ - sz * 0.7, mid);
    push(bendX - sx * 0.7, height * 0.55, bendZ - sz * 0.7, mid);
    push(bendX + sx * 0.7, height * 0.55, bendZ + sz * 0.7, mid);
    push(tipX, height, tipZ, top);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  const normals = new Float32Array(positions.length);
  for (let i = 1; i < normals.length; i += 3) normals[i] = 1;
  geometry.setAttribute("normal", new BufferAttribute(normals, 3));
  return geometry;
}

/** The tufts' material: vertex colours, both sides. Pass it through `Kit.track`. */
export function tuftMaterial() {
  return new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
}

/** A coarse grid of discs (x, z, radius), to ask quickly whether a point is clear of them. */
export class DiscGrid {
  private readonly cells = new Map<string, number[]>();

  constructor(private readonly cell = 8) {}

  add(x: number, z: number, radius: number) {
    const c = this.cell;
    for (let i = Math.floor((x - radius) / c); i <= Math.floor((x + radius) / c); i++) {
      for (let k = Math.floor((z - radius) / c); k <= Math.floor((z + radius) / c); k++) {
        const key = `${i},${k}`;
        let list = this.cells.get(key);
        if (!list) this.cells.set(key, (list = []));
        list.push(x, z, radius);
      }
    }
  }

  /** Whether (x, z) is within `pad` of any disc. */
  hits(x: number, z: number, pad = 0) {
    const list = this.cells.get(`${Math.floor(x / this.cell)},${Math.floor(z / this.cell)}`);
    if (!list) return false;
    for (let i = 0; i < list.length; i += 3) {
      const r = list[i + 2]! + pad;
      const dx = list[i]! - x;
      const dz = list[i + 1]! - z;
      if (dx * dx + dz * dz < r * r) return true;
    }
    return false;
  }
}

// ---------------------------------------------------------------- trees

/** One look of tree, built in world units at size 1 (about 6 to 8 tall). */
export interface TreeVariant {
  parts: { geometry: BufferGeometry; material: Material }[];
  size: { w: number; h: number; d: number };
}

const up = new Vector3(0, 1, 0);

/** Colours every vertex of `geometry` by `paint(position)`, as a `color` attribute. */
function paint(geometry: BufferGeometry, colour: (p: Vector3) => Color) {
  const position = geometry.getAttribute("position");
  const colors = new Float32Array(position.count * 3);
  const p = new Vector3();
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i);
    const c = colour(p);
    colors.set([c.r, c.g, c.b], i * 3);
  }
  geometry.setAttribute("color", new BufferAttribute(colors, 3));
  return geometry;
}

/** A plain piece: placed by `matrix`, faceted (or smooth), with only position, normal and colour. */
function part(geometry: BufferGeometry, matrix: Matrix4, faceted: boolean) {
  let g = geometry;
  g.deleteAttribute("uv");
  if (faceted) {
    g = (g.index ? g.toNonIndexed() : g).applyMatrix4(matrix);
    g.computeVertexNormals();
  } else {
    if (!g.index) {
      g.deleteAttribute("normal");
      g = mergeVertices(g);
    }
    g.applyMatrix4(matrix);
    g.computeVertexNormals();
    g = g.toNonIndexed();
  }
  return g;
}

/** A lumpy blob: an icosahedron with its corners pushed in and out. */
function blob(radius: number, detail: number, bumpiness: number, random: () => number) {
  const base = new IcosahedronGeometry(radius, detail);
  base.deleteAttribute("normal");
  base.deleteAttribute("uv");
  const g = mergeVertices(base);
  const position = g.getAttribute("position");
  const p = new Vector3();
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i);
    p.multiplyScalar(1 + (random() - 0.5) * bumpiness);
    position.setXYZ(i, p.x, p.y, p.z);
  }
  return g;
}

const compose = (x: number, y: number, z: number, sx: number, sy: number, sz: number, tilt?: Quaternion) =>
  new Matrix4().compose(new Vector3(x, y, z), tilt ?? new Quaternion(), new Vector3(sx, sy, sz));

/** A limb from `a` to `b`, `r0` thick at `a` and `r1` at `b`, as a tapered cylinder. */
function limb(a: Vector3, b: Vector3, r0: number, r1: number, sides: number) {
  const length = a.distanceTo(b);
  const g = new CylinderGeometry(r1, r0, length, sides, 1, true).translate(0, length / 2, 0);
  const turn = new Quaternion().setFromUnitVectors(up, b.clone().sub(a).normalize());
  return part(g, new Matrix4().compose(a, turn, new Vector3(1, 1, 1)), true);
}

function sizeOf(parts: { geometry: BufferGeometry }[]) {
  const box = parts[0]!.geometry.boundingBox!.clone();
  for (const { geometry } of parts) {
    geometry.computeBoundingBox();
    box.union(geometry.boundingBox!);
  }
  return { w: box.max.x - box.min.x, h: box.max.y, d: box.max.z - box.min.z };
}

function variant(parts: { geometry: BufferGeometry; material: Material }[]): TreeVariant {
  for (const { geometry } of parts) geometry.computeBoundingBox();
  return { parts, size: sizeOf(parts) };
}

/** A trunk with `branches` limbs spreading from `fork`, in bark colours; returns the limbs' ends. */
function trunk(random: () => number, height: number, fork: number, branches: number, spread: number) {
  const bark = new Color(0x6b4a33);
  const dark = new Color(0x4a3324);
  const pieces: BufferGeometry[] = [];
  const top = new Vector3((random() - 0.5) * 0.3, height, (random() - 0.5) * 0.3);
  pieces.push(limb(new Vector3(0, 0, 0), top, 0.34, 0.2, 7));
  const ends: Vector3[] = [top];
  for (let i = 0; i < branches; i++) {
    const angle = (i / branches) * Math.PI * 2 + random() * 0.9;
    const start = new Vector3(top.x * fork, height * fork, top.z * fork);
    const end = new Vector3(
      start.x + Math.cos(angle) * spread * (0.7 + random() * 0.4),
      height + 0.5 + random() * 0.9,
      start.z + Math.sin(angle) * spread * (0.7 + random() * 0.4),
    );
    pieces.push(limb(start, end, 0.16, 0.08, 5));
    ends.push(end);
  }
  const geometry = mergeGeometries(pieces)!;
  paint(geometry, (p) => dark.clone().lerp(bark, Math.min(1, p.y / height)));
  return { geometry, ends };
}

let leafTexture: CanvasTexture | null = null;
/** A cluster of painted leaves on a clear ground, for the leaf cards. */
function leaves() {
  if (leafTexture) return leafTexture;
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const c = canvas.getContext("2d")!;
  const random = seeded(91);
  const greens = ["#3f6f32", "#4f8a3c", "#5f9c45", "#6fae4f", "#86bf5c", "#3a6330"];
  for (let i = 0; i < 260; i++) {
    // Denser in the middle, thinning to ragged edges.
    const r = Math.sqrt(random()) * size * 0.44;
    const a = random() * Math.PI * 2;
    const x = size / 2 + Math.cos(a) * r;
    const y = size / 2 + Math.sin(a) * r;
    c.save();
    c.translate(x, y);
    c.rotate(random() * Math.PI * 2);
    c.fillStyle = greens[Math.floor(random() * greens.length)]!;
    c.beginPath();
    c.ellipse(0, 0, 13 + random() * 7, 5 + random() * 3, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
  leafTexture = new CanvasTexture(canvas);
  leafTexture.colorSpace = SRGBColorSpace;
  return leafTexture;
}

/**
 * The tree looks, three variants each, with their materials passed through
 * `track` (the map's fading). Null for `kenney`, which uses the packed models.
 */
export function treeVariants(style: TreeStyle, track: <T extends Material>(m: T) => T): TreeVariant[] | null {
  if (style === "kenney") return null;
  const bark = track(new MeshLambertMaterial({ vertexColors: true }));
  const random = seeded(style === "canopy" ? 11 : style === "round" ? 23 : 37);
  const out: TreeVariant[] = [];

  if (style === "canopy") {
    const leaf = track(new MeshLambertMaterial({ vertexColors: true }));
    const under = new Color(0x2f5a2c);
    const over = new Color(0x86b85a);
    for (let v = 0; v < 3; v++) {
      const height = 2.2 + random() * 0.8;
      const { geometry: wood, ends } = trunk(random, height, 0.7, 3, 1.6);
      const clumps: BufferGeometry[] = [];
      // A wide, flat-topped crown: clumps on the limbs' ends and one over the middle.
      const spots = [...ends, new Vector3(0, height + 1.6, 0)];
      for (const end of spots) {
        const r = 1.1 + random() * 0.5;
        const g = blob(1, 1, 0.35, random);
        clumps.push(part(g, compose(end.x, end.y + 0.5, end.z, r * 1.5, r * 0.85, r * 1.5), true));
      }
      const crown = mergeGeometries(clumps)!;
      crown.computeBoundingBox();
      const { min, max } = crown.boundingBox!;
      paint(crown, (p) => {
        const t = (p.y - min.y) / (max.y - min.y);
        return under.clone().lerp(over, Math.pow(t, 0.8)).multiplyScalar(0.92 + random() * 0.16);
      });
      out.push(variant([{ geometry: wood, material: bark }, { geometry: crown, material: leaf }]));
    }
  } else if (style === "round") {
    const leaf = track(new MeshLambertMaterial({ vertexColors: true }));
    const under = new Color(0x3d7a3a);
    const over = new Color(0xa8d873);
    const shapes = [
      [[0, 0, 0, 1.9, 1.9]],
      [[0, -0.3, 0, 1.8, 1.7], [0.2, 1.6, 0.1, 1.2, 1.2]],
      [[0, 0.4, 0, 1.25, 2.6]],
    ];
    for (const shape of shapes) {
      const height = 1.8 + random() * 0.4;
      const wood = limb(new Vector3(0, 0, 0), new Vector3(0, height + 0.6, 0), 0.24, 0.16, 8);
      paint(wood, () => new Color(0x6b4a33));
      const balls = shape.map(([x, y, z, r, h]) =>
        part(new IcosahedronGeometry(1, 3), compose(x!, height + h! * 0.9 + y!, z!, r!, h!, r!), false),
      );
      const crown = mergeGeometries(balls)!;
      crown.computeBoundingBox();
      const { min, max } = crown.boundingBox!;
      paint(crown, (p) => under.clone().lerp(over, Math.pow((p.y - min.y) / (max.y - min.y), 1.1)));
      out.push(variant([{ geometry: wood, material: bark }, { geometry: crown, material: leaf }]));
    }
  } else {
    const leaf = track(
      new MeshLambertMaterial({ map: leaves(), vertexColors: true, alphaTest: 0.5, side: DoubleSide }),
    );
    for (let v = 0; v < 3; v++) {
      const height = 2.4 + random() * 0.8;
      const { geometry: wood, ends } = trunk(random, height, 0.65, 4, 1.4);
      const centre = new Vector3(0, height + 1.3, 0);
      const cards: BufferGeometry[] = [];
      const clusters = 14 + Math.floor(random() * 5);
      for (let i = 0; i < clusters; i++) {
        // On an ellipsoid round the crown's centre, more round the limbs' ends.
        const end = ends[i % ends.length]!;
        const a = random() * Math.PI * 2;
        const e = (random() - 0.3) * 1.2;
        const at = new Vector3(
          end.x * 0.6 + Math.cos(a) * 1.9 * Math.cos(e),
          centre.y + Math.sin(e) * 1.4,
          end.z * 0.6 + Math.sin(a) * 1.9 * Math.cos(e),
        );
        const s = 2 + random() * 0.9;
        // Shaded darker low in the crown and on its inside.
        const shade = 0.72 + 0.3 * Math.min(1, Math.max(0, (at.y - centre.y + 1.4) / 2.8));
        for (let k = 0; k < 3; k++) {
          // Three cards crossed at random angles.
          const turn = new Quaternion().setFromEuler(new Euler(random() * Math.PI, random() * Math.PI, random() * Math.PI));
          const card = new PlaneGeometry(s, s).applyMatrix4(new Matrix4().compose(at, turn, new Vector3(1, 1, 1)));
          // Normals pointing out of the crown, so it lights as one soft mass, not as flat cards.
          const position = card.getAttribute("position");
          const normal = card.getAttribute("normal");
          const p = new Vector3();
          for (let i = 0; i < position.count; i++) {
            p.fromBufferAttribute(position, i).sub(centre).normalize().lerp(up, 0.3).normalize();
            normal.setXYZ(i, p.x, p.y, p.z);
          }
          const tint = shade * (0.92 + random() * 0.16);
          paint(card, () => new Color(tint, tint, tint));
          cards.push(card);
        }
      }
      const crown = mergeGeometries(cards)!;
      out.push(variant([{ geometry: wood, material: bark }, { geometry: crown, material: leaf }]));
    }
  }
  return out;
}
