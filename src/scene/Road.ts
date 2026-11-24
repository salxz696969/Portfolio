import {
  BoxGeometry,
  CylinderGeometry,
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
import { gridTexture, plateTexture, roadTexture, windowsTexture } from "./textures";

export const SIGN_SPACING = 16;
const ROAD_WIDTH = 3.6;
const SIGN_X = 2.9;
const POST_SPACING = 10;

/**
 * The road world. Everything sits in one group that slides towards the camera
 * (`setOffset`) while the car stays put, so the car never leaves the frame.
 */
export class Road {
  readonly group = new Group();

  private readonly anchors: Object3D[] = [];
  private readonly fading: Material[] = [];

  constructor(stops: number, monoFont: string) {
    const length = (stops + 2) * SIGN_SPACING + 140;
    const zFar = -length;
    const zNear = 40;
    const span = zNear - zFar;
    const zMid = (zNear + zFar) / 2;

    const fade = <T extends Material>(material: T): T => {
      material.transparent = true;
      material.userData.baseOpacity = material.opacity;
      this.fading.push(material);
      return material;
    };

    const ground = new Mesh(
      new PlaneGeometry(240, span),
      fade(new MeshBasicMaterial({ map: gridTexture(60, span / 4) })),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -0.02, zMid);

    const road = new Mesh(
      new PlaneGeometry(ROAD_WIDTH, span),
      fade(
        new MeshBasicMaterial({
          map: roadTexture(span / 8),
          polygonOffset: true,
          polygonOffsetFactor: -2,
        }),
      ),
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0, zMid);
    this.group.add(ground, road);

    // Street lamps on both sides.
    const lampCount = Math.floor(span / POST_SPACING) * 2;
    const posts = new InstancedMesh(
      new CylinderGeometry(0.04, 0.055, 2.4, 8),
      fade(new MeshStandardMaterial({ color: 0x1a2a4d, metalness: 0.6, roughness: 0.4 })),
      lampCount,
    );
    const lamps = new InstancedMesh(
      new SphereGeometry(0.1, 12, 8),
      fade(new MeshBasicMaterial({ color: 0x9fe8ff, toneMapped: false })),
      lampCount,
    );
    const m = new Matrix4();
    for (let i = 0; i < lampCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const z = zNear - Math.floor(i / 2) * POST_SPACING;
      posts.setMatrixAt(i, m.makeTranslation(side * 2.35, 1.2, z));
      lamps.setMatrixAt(i, m.makeTranslation(side * 2.35, 2.45, z));
    }
    this.group.add(posts, lamps);

    // A loose skyline on both sides, faded by fog.
    const buildingCount = 150;
    const buildings = new InstancedMesh(
      new BoxGeometry(1, 1, 1),
      fade(new MeshBasicMaterial({ map: windowsTexture() })),
      buildingCount,
    );
    const position = new Vector3();
    const scale = new Vector3();
    const rotation = new Quaternion();
    for (let i = 0; i < buildingCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const height = 2 + Math.random() ** 2 * 14;
      scale.set(1.5 + Math.random() * 3, height, 1.5 + Math.random() * 3);
      position.set(side * (7 + Math.random() * 28), height / 2, zNear - Math.random() * span);
      buildings.setMatrixAt(i, m.compose(position, rotation, scale));
    }
    this.group.add(buildings);

    // One sign per stop, alternating sides, angled towards the road.
    const poleGeometry = new CylinderGeometry(0.05, 0.05, 1.9, 10);
    const plateGeometry = new RoundedBoxGeometry(0.92, 0.52, 0.06, 2, 0.05);
    const faceGeometry = new PlaneGeometry(0.84, 0.46);
    const poleMaterial = fade(
      new MeshStandardMaterial({ color: 0x1a2a4d, metalness: 0.6, roughness: 0.4 }),
    );
    for (let i = 0; i < stops; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const sign = new Group();
      sign.position.set(side * SIGN_X, 0, -(i + 1) * SIGN_SPACING);
      sign.rotation.y = -side * 0.35;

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

  /** Slides the whole road towards the camera by `distance`. */
  setOffset(distance: number) {
    this.group.position.z = distance;
  }

  setPresence(presence: number) {
    this.group.visible = presence > 0.001;
    for (const material of this.fading) {
      material.opacity = (material.userData.baseOpacity as number) * presence;
    }
  }

  /** World z of sign `index` at the current offset. */
  signZ(index: number) {
    return -(index + 1) * SIGN_SPACING + this.group.position.z;
  }

  /** World position just above sign `index`, where its card hangs. */
  signAnchor(index: number, out: Vector3) {
    return this.anchors[index]!.getWorldPosition(out);
  }

  dispose() {
    disposeTree(this.group);
  }
}
