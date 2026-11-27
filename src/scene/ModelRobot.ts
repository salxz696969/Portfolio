import {
  AdditiveBlending,
  AnimationMixer,
  Box3,
  type Bone,
  ConeGeometry,
  Euler,
  Group,
  type Material,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PointLight,
  Quaternion,
  SkinnedMesh,
  Vector3,
} from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { disposeTree } from "./dispose";
import { FaceScreen } from "./FaceScreen";
import { clamp, damp } from "./math";
import { ROBOT_CENTER_Y, type TourRobot } from "./TourRobot";

const CYAN = 0x00c7ff;
/** Height of the model itself; the thruster flame hangs below it. */
const MODEL_HEIGHT = 2.05;
/** The pose clip holds one pose per frame at this rate. */
const FPS = 24;
/** Frames of the pose clip used for each pose (see scripts/robot-model/README.md). */
const FRAMES = { idle: 10, idleAlt: 11, present: 7, wave: 1, waveAlt: 2, seated: 16 } as const;
type PoseName = keyof typeof FRAMES;

interface Pose {
  q: Quaternion[];
  p: Vector3[];
}

/** Loads the robot model (a rigged glTF with a pose clip and a `face_screen` material). */
export function loadRobotModel(url: string): Promise<GLTF> {
  return new GLTFLoader().loadAsync(url);
}

/**
 * The tour robot as a rigged 3D model. Its pose clip is sampled once into a
 * few poses (idle, present, wave, seated); every frame the bones are blended
 * between them from the same controls the director drives the built-in robot
 * with. The face screen shows the FaceScreen canvas.
 */
export class ModelRobot implements TourRobot {
  readonly root = new Group();
  readonly screen: FaceScreen;

  power = 1;
  thrust = 0.45;
  wave = 0;
  present = 0;
  seated = 0;
  headYaw = 0;

  private readonly rig = new Group();
  private readonly model: Group;
  private readonly bones: Bone[] = [];
  private readonly poses: Record<PoseName, Pose>;
  private readonly head: Bone | null;
  private readonly headMarker = new Object3D();
  private readonly flame = new Group();
  private readonly flameMaterials: MeshBasicMaterial[] = [];
  private readonly thrusterLight = new PointLight(CYAN, 0, 3.2, 2);
  private readonly q = new Quaternion();
  private readonly v = new Vector3();
  private readonly e = new Euler();
  private headYawNow = 0;
  private droop = 0;

  constructor(gltf: GLTF, faceUrl: string, monoFont: string) {
    const clip = gltf.animations[0];
    if (!clip) throw new Error("Robot model has no pose clip");
    this.model = gltf.scene;
    this.root.add(this.rig);
    this.rig.add(this.model);

    // glTF UVs have their origin at the top left, so the canvas must not be flipped.
    this.screen = new FaceScreen(faceUrl, monoFont, { flipY: false });
    const screenMaterial = new MeshBasicMaterial({ map: this.screen.texture, toneMapped: false });
    let hasScreen = false;
    this.model.traverse((node) => {
      if ((node as Bone).isBone) this.bones.push(node as Bone);
      if (!(node instanceof Mesh)) return;
      // Skinned and placed in camera space: its bounds don't follow the pose.
      node.frustumCulled = false;
      const material = node.material as Material;
      if (material.name === "face_screen") {
        node.material = screenMaterial;
        material.dispose();
        hasScreen = true;
      } else if (material.transparent) {
        material.transparent = false;
        material.alphaTest = 0.5;
      }
    });
    if (!hasScreen) {
      screenMaterial.dispose();
      throw new Error("Robot model has no face_screen material");
    }

    // Sample the poses from the clip.
    const mixer = new AnimationMixer(this.model);
    const action = mixer.clipAction(clip).play();
    const t0 = Math.min(...clip.tracks.map((track) => track.times[0] ?? 0));
    const sample = (frame: number): Pose => {
      action.time = t0 + (frame - 1) / FPS;
      mixer.update(0);
      return {
        q: this.bones.map((bone) => bone.quaternion.clone()),
        p: this.bones.map((bone) => bone.position.clone()),
      };
    };
    this.poses = Object.fromEntries(
      Object.entries(FRAMES).map(([name, frame]) => [name, sample(frame)]),
    ) as Record<PoseName, Pose>;
    action.stop();
    mixer.uncacheRoot(this.model);
    this.applyPose(this.poses.idle);

    // Fit: MODEL_HEIGHT tall, centred on x/z, visual centre at ROBOT_CENTER_Y.
    this.root.updateMatrixWorld(true);
    const box = new Box3().setFromObject(this.model);
    const size = box.getSize(new Vector3());
    const centre = box.getCenter(new Vector3());
    const s = MODEL_HEIGHT / size.y;
    this.model.scale.setScalar(s);
    this.model.position.set(-centre.x * s, ROBOT_CENTER_Y - centre.y * s, -centre.z * s);
    const top = ROBOT_CENTER_Y + MODEL_HEIGHT / 2;
    const bottom = ROBOT_CENTER_Y - MODEL_HEIGHT / 2;

    // Speech-bubble anchor just above the head, riding on the head bone.
    this.head =
      this.bones.find((bone) => /^DEF-?Head$/i.test(bone.name)) ??
      this.bones.find((bone) => /head/i.test(bone.name)) ??
      null;
    this.root.updateMatrixWorld(true);
    if (this.head) {
      this.head.add(this.headMarker);
      this.headMarker.position.copy(this.head.worldToLocal(this.v.set(0, top + 0.1, 0)));
    } else {
      this.rig.add(this.headMarker);
      this.headMarker.position.set(0, top + 0.1, 0);
    }

    // Thruster flame under the base: cones pointing down; scaling the group lengthens it.
    this.flame.position.y = bottom + 0.05;
    for (const [radius, length, color, opacity] of [
      [0.13, 0.6, 0x37d2ff, 0.55],
      [0.065, 0.36, 0xe6fbff, 0.9],
    ] as const) {
      const material = new MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
        blending: AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      });
      this.flameMaterials.push(material);
      const cone = new Mesh(new ConeGeometry(radius, length, 20, 1, true), material);
      cone.rotation.x = Math.PI;
      cone.position.y = -length / 2;
      this.flame.add(cone);
    }
    this.rig.add(this.flame);
    this.thrusterLight.position.y = bottom - 0.3;
    this.rig.add(this.thrusterLight);
  }

  update(dt: number, time: number) {
    const power = clamp(this.power);
    this.screen.update(dt, time);

    // Bob gently while hovering; sit still in the car.
    const hover = (1 - this.seated) * power;
    this.rig.position.y = Math.sin(time * 2.1) * 0.05 * hover;
    this.rig.rotation.z = Math.sin(time * 1.3) * 0.03 * hover;

    // Thruster flame.
    const thrust = clamp(this.thrust) * power * (1 - this.seated);
    const flicker = 1 + Math.sin(time * 43) * 0.07 + (Math.random() - 0.5) * 0.08;
    this.flame.visible = thrust > 0.02;
    this.flame.scale.set(
      0.8 + thrust * 0.35,
      (0.25 + thrust * 1.15) * flicker,
      0.8 + thrust * 0.35,
    );
    this.flameMaterials.forEach((material, i) => {
      material.opacity = (i === 0 ? 0.55 : 0.9) * Math.min(1, thrust * 2);
    });
    this.thrusterLight.intensity = thrust * 6;

    // Pose: a slow idle sway, with present, a waving arm and sitting blended on top.
    const { idle, idleAlt, present, wave, waveAlt, seated } = this.poses;
    const sway = 0.5 + 0.5 * Math.sin(time * 0.8);
    const flap = 0.5 + 0.5 * Math.sin(time * 9);
    const wPresent = clamp(this.present);
    const wWave = clamp(this.wave);
    const wSeated = clamp(this.seated);
    for (let k = 0; k < this.bones.length; k++) {
      const bone = this.bones[k]!;
      bone.quaternion
        .copy(idle.q[k]!)
        .slerp(idleAlt.q[k]!, sway)
        .slerp(present.q[k]!, wPresent)
        .slerp(this.q.copy(wave.q[k]!).slerp(waveAlt.q[k]!, flap), wWave)
        .slerp(seated.q[k]!, wSeated);
      bone.position
        .copy(idle.p[k]!)
        .lerp(idleAlt.p[k]!, sway)
        .lerp(present.p[k]!, wPresent)
        .lerp(this.v.copy(wave.p[k]!).lerp(waveAlt.p[k]!, flap), wWave)
        .lerp(seated.p[k]!, wSeated);
    }

    // Head: droops when off, turns on request.
    this.droop = damp(this.droop, (1 - power) * 0.5, 6, dt);
    this.headYawNow = damp(this.headYawNow, this.headYaw, 4, dt);
    this.head?.quaternion.multiply(this.q.setFromEuler(this.e.set(this.droop, this.headYawNow, 0)));
  }

  headTop(out: Vector3) {
    return this.headMarker.getWorldPosition(out);
  }

  dispose() {
    this.root.traverse((node) => {
      if (node instanceof SkinnedMesh) node.skeleton.dispose();
    });
    disposeTree(this.root);
  }

  private applyPose(pose: Pose) {
    this.bones.forEach((bone, k) => {
      bone.quaternion.copy(pose.q[k]!);
      bone.position.copy(pose.p[k]!);
    });
  }
}
