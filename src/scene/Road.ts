import {
  BoxGeometry,
  BufferGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  Quaternion,
  SphereGeometry,
  Vector3,
  type Material,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { disposeTree } from "./dispose";
import { distanceToRoad, newRoadPoint, pathEnd, sampleRoad, type RoadPath } from "./roadPath";
import { scenePalette } from "./palette";
import { gridTexture, plateTexture, roadTexture, windowsTexture } from "./textures";

export const SIGN_SPACING = 18;
const ROAD_WIDTH = 3.6;
const SIGN_OUT = 2.9;
const POST_SPACING = 10;
const LAMP_OUT = 2.35;
/** One road texture tile covers this much road. */
const TILE_LENGTH = 8;

/** A flat strip `width` wide along the path, textured lengthwise by road distance. */
function ribbon(path: RoadPath, width: number): BufferGeometry {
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
    positions.set([x - rx * half, 0, z - rz * half, x + rx * half, 0, z + rz * half], i * 6);
    normals.set([0, 1, 0, 0, 1, 0], i * 6);
    const v = (path.start + i * path.step) / TILE_LENGTH;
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
 * The road world, built along the path and watched from its right-hand side
 * (+z, the camera's side). Lamps, signs and buildings all stand on the far
 * side so nothing comes between the camera and the car.
 */
export class Road {
  readonly group = new Group();

  private readonly anchors: Object3D[] = [];
  private readonly fading: Material[] = [];

  constructor(path: RoadPath, stops: number, monoFont: string) {
    const fade = <T extends Material>(material: T): T => {
      material.transparent = true;
      material.userData.baseOpacity = material.opacity;
      this.fading.push(material);
      return material;
    };
    const point = newRoadPoint();
    const end = pathEnd(path);
    /** Moves `out` units to the far side of the road at `point`. */
    const farSide = (out: number) => ({
      x: point.x - Math.cos(point.heading) * out,
      z: point.z - Math.sin(point.heading) * out,
    });

    // Ground grid under the whole route.
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (let i = 0; i < path.x.length; i++) {
      minX = Math.min(minX, path.x[i]!);
      maxX = Math.max(maxX, path.x[i]!);
      minZ = Math.min(minZ, path.z[i]!);
      maxZ = Math.max(maxZ, path.z[i]!);
    }
    const margin = 120;
    const groundW = maxX - minX + margin * 2;
    const groundD = maxZ - minZ + margin * 2;
    const ground = new Mesh(
      new PlaneGeometry(groundW, groundD),
      fade(new MeshBasicMaterial({ map: gridTexture(groundW / 4, groundD / 4) })),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set((minX + maxX) / 2, -0.02, (minZ + maxZ) / 2);

    const road = new Mesh(
      ribbon(path, ROAD_WIDTH),
      fade(
        new MeshBasicMaterial({
          map: roadTexture(1),
          polygonOffset: true,
          polygonOffsetFactor: -2,
        }),
      ),
    );
    this.group.add(ground, road);

    // Street lamps along the far side.
    const lampCount = Math.floor((end - path.start) / POST_SPACING);
    const posts = new InstancedMesh(
      new CylinderGeometry(0.04, 0.055, 2.4, 8),
      fade(new MeshStandardMaterial({ color: 0x1a2a4d, metalness: 0.6, roughness: 0.4 })),
      lampCount,
    );
    const lamps = new InstancedMesh(
      new SphereGeometry(0.1, 12, 8),
      fade(new MeshBasicMaterial({ color: scenePalette().tint, toneMapped: false })),
      lampCount,
    );
    const m = new Matrix4();
    for (let i = 0; i < lampCount; i++) {
      sampleRoad(path, path.start + i * POST_SPACING, point);
      const { x, z } = farSide(LAMP_OUT);
      posts.setMatrixAt(i, m.makeTranslation(x, 1.2, z));
      lamps.setMatrixAt(i, m.makeTranslation(x, 2.45, z));
    }
    this.group.add(posts, lamps);

    // A loose skyline behind the road, kept clear of it where it cuts back.
    const buildingCount = 150;
    const buildings = new InstancedMesh(
      new BoxGeometry(1, 1, 1),
      fade(new MeshBasicMaterial({ map: windowsTexture() })),
      buildingCount,
    );
    const position = new Vector3();
    const scale = new Vector3();
    const rotation = new Quaternion();
    const up = new Vector3(0, 1, 0);
    let placed = 0;
    for (let tries = 0; placed < buildingCount && tries < buildingCount * 20; tries++) {
      const height = 2 + Math.random() ** 2 * 14;
      scale.set(1.5 + Math.random() * 3, height, 1.5 + Math.random() * 3);
      sampleRoad(path, path.start + Math.random() * (end - path.start), point);
      const { x, z } = farSide(8 + Math.random() * 36);
      position.set(x, height / 2, z);
      const footprint = Math.hypot(scale.x, scale.z) / 2;
      if (distanceToRoad(path, x, z) < 5 + footprint) continue;
      rotation.setFromAxisAngle(up, Math.PI / 2 - point.heading);
      buildings.setMatrixAt(placed++, m.compose(position, rotation, scale));
    }
    buildings.count = placed;
    this.group.add(buildings);

    // One sign per stop on the far side, turned to the camera and a little towards the car.
    const poleGeometry = new CylinderGeometry(0.05, 0.05, 1.9, 10);
    const plateGeometry = new RoundedBoxGeometry(0.92, 0.52, 0.06, 2, 0.05);
    const faceGeometry = new PlaneGeometry(0.84, 0.46);
    const poleMaterial = fade(
      new MeshStandardMaterial({ color: 0x1a2a4d, metalness: 0.6, roughness: 0.4 }),
    );
    for (let i = 0; i < stops; i++) {
      sampleRoad(path, this.signDistance(i), point);
      const { x, z } = farSide(SIGN_OUT);
      const sign = new Group();
      sign.position.set(x, 0, z);
      sign.rotation.y = Math.PI / 2 - point.heading - 0.35;

      const pole = new Mesh(poleGeometry, poleMaterial);
      pole.position.y = 0.95;
      const plate = new Mesh(plateGeometry, poleMaterial);
      plate.position.y = 2.05;
      const face = new Mesh(
        faceGeometry,
        fade(
          new MeshBasicMaterial({
            map: plateTexture(String(i + 1).padStart(2, "0"), monoFont),
            toneMapped: false,
          }),
        ),
      );
      face.position.set(0, 2.05, 0.035);
      const anchor = new Object3D();
      anchor.position.set(0, 2.5, 0);
      sign.add(pole, plate, face, anchor);
      this.anchors.push(anchor);
      this.group.add(sign);
    }
  }

  setPresence(presence: number) {
    this.group.visible = presence > 0.001;
    for (const material of this.fading) {
      material.opacity = (material.userData.baseOpacity as number) * presence;
    }
  }

  /** Road distance of sign `index`. */
  signDistance(index: number) {
    return (index + 1) * SIGN_SPACING;
  }

  /** World position just above sign `index`, where its card hangs. */
  signAnchor(index: number, out: Vector3) {
    return this.anchors[index]!.getWorldPosition(out);
  }

  dispose() {
    disposeTree(this.group);
  }
}
