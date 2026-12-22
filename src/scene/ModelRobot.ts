import {
  AdditiveBlending,
  AnimationMixer,
  Box3,
  type Bone,
  CanvasTexture,
  CircleGeometry,
  DoubleSide,
  Euler,
  Group,
  type Material,
  Mesh,
  MeshBasicMaterial,
  NormalBlending,
  Object3D,
  PointLight,
  Quaternion,
  SkinnedMesh,
  TorusGeometry,
  Vector3,
} from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { disposeTree } from "./dispose";
import { FaceScreen, type FaceStyle } from "./FaceScreen";
import { clamp, damp, lerp } from "./math";
import { hexNumber, rgba, scenePalette } from "./palette";
import { ROBOT_CENTER_Y, type TourRobot } from "./TourRobot";

/** Height of the model itself; the thruster flame hangs below it. */
const MODEL_HEIGHT = 2.05;
/** The pose clip holds one pose per frame at this rate. */
const FPS = 24;
/** Frames of the pose clip used for each pose (see scripts/robot-model/README.md). */
const FRAMES = { idle: 10, idleAlt: 11, present: 7, wave: 1, waveAlt: 2, seated: 16 } as const;
type PoseName = keyof typeof FRAMES;
/**
 * Extra arm rotation (radians, on top of the seated pose) that puts the hands
 * on the car's steering wheel: shoulder forward, arms in, elbows bent, and how
 * far a full turn moves each hand along the rim.
 */
const ARM_REACH = {
  forward: 0.8,
  inward: 0.4,
  elbow: -0.9,
  steer: 0.35,
  /** Shoulder and elbow change that follows the wheel down when the car stops (Car's WHEEL_DROP). */
  dropForward: -1.0,
  dropElbow: 0,
} as const;
/**
 * Extra arm rotation (on top of the idle pose) for working the touch screen.
 * The swiping arm (the robot's left, on the viewer's right) is raised forward
 * over the screen, then turned about the body's vertical axis at the
 * shoulder, so the hand sweeps sideways in front of the body instead of
 * swinging through it. A small dip of shoulder and elbow puts the fingertip
 * on the glass. The other hand rests by the screen's edge.
 */
const CONSOLE_REACH = {
  forward: 1.2,
  /** Held out from the side, so the upper arm clears the chest as it sweeps. */
  out: 0.45,
  /** Turn about the vertical with the finger at the viewer's right edge … left edge.
   *  Further in than this and the upper arm sinks into the chest. */
  sweepRight: 0.3,
  sweepLeft: -0.5,
  elbow: -0.35,
  touchForward: -0.14,
  touchElbow: 0.12,
  /** Raised further (and the elbow straighter) with the finger at the screen's far edge, for swiping up. */
  upForward: 0.3,
  upElbow: 0.25,
  restForward: 0.45,
  restInward: 0.2,
  restElbow: -0.5,
};

interface Pose {
  q: Quaternion[];
  p: Vector3[];
}

/** A soft disc in the accent colour that fades to nothing at the edge, for the hover glow. */
function radialGlow() {
  const { accent, tint } = scenePalette();
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, rgba(tint, 0.9));
  gradient.addColorStop(0.35, rgba(accent, 0.45));
  gradient.addColorStop(1, rgba(accent, 0));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  return new CanvasTexture(canvas);
}

/**
 * Loads the robot model (a rigged glTF with a pose clip and a `face_screen`
 * material), meshopt-compressed by scripts/robot-model/compress-glb.mjs.
 */
export function loadRobotModel(
  url: string,
  onProgress?: (event: ProgressEvent) => void,
): Promise<GLTF> {
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url, onProgress);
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
  steer = 0;
  wheelDrop = 0;
  console = 0;
  swipe = 1;
  swipeUp = 0;
  touch = 0;
  headPitch = 0;

  private readonly rig = new Group();
  private readonly model: Group;
  private readonly bones: Bone[] = [];
  private readonly poses: Record<PoseName, Pose>;
  private readonly head: Bone | null;
  /** Upper arm and forearm bones per side (+1 left, -1 right), for holding the steering wheel. */
  private readonly arms: { side: number; upper: Bone; fore: Bone | undefined }[] = [];
  private readonly headMarker = new Object3D();
  private readonly hoverField = new Group();
  private readonly rings: Mesh<TorusGeometry, MeshBasicMaterial>[] = [];
  private readonly hoverGlow: Mesh<CircleGeometry, MeshBasicMaterial>;
  /** Neon strength of the hover field (see Palette.glow). */
  private readonly glow = scenePalette().glow;
  private accent = hexNumber(scenePalette().accent);
  private readonly thrusterLight = new PointLight(this.accent, 0, 3.2, 2);
  private readonly q = new Quaternion();
  private readonly v = new Vector3();
  private readonly e = new Euler();
  private readonly headEuler = new Euler(0, 0, 0, "YXZ");
  private readonly up = new Vector3(0, 1, 0);
  private readonly rigWorld = new Quaternion();
  private headYawNow = 0;
  private headPitchNow = 0;
  private droop = 0;

  constructor(gltf: GLTF, faceUrl: string, faceStyle: FaceStyle = "photo") {
    const clip = gltf.animations[0];
    if (!clip) throw new Error("Robot model has no pose clip");
    this.model = gltf.scene;
    this.root.add(this.rig);
    this.rig.add(this.model);

    // glTF UVs have their origin at the top left, so the canvas must not be flipped.
    this.screen = new FaceScreen(faceUrl, { flipY: false, style: faceStyle });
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
        // Cut-out instead of blended. It must write depth too, or whatever is
        // drawn after it (the road, the car) covers it.
        material.transparent = false;
        material.alphaTest = 0.5;
        material.depthWrite = true;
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
    // glTF bone names lose their dots ("DEF-upper_arm.L" → "DEF-upper_armL").
    for (const [letter, side] of [
      ["L", 1],
      ["R", -1],
    ] as const) {
      const bone = (part: string) =>
        this.bones.find((b) => new RegExp(`^DEF-${part}\\.?${letter}$`).test(b.name));
      const upper = bone("upper_arm");
      if (upper) this.arms.push({ side, upper, fore: bone("forearm") });
    }

    this.root.updateMatrixWorld(true);
    if (this.head) {
      this.head.add(this.headMarker);
      this.headMarker.position.copy(this.head.worldToLocal(this.v.set(0, top + 0.1, 0)));
    } else {
      this.rig.add(this.headMarker);
      this.headMarker.position.set(0, top + 0.1, 0);
    }

    // Hover field under the base: rings over a soft glow, no flame. Neon
    // palettes add them on as light; flat ones paint them on, fainter.
    const glowMaterial = (opacity: number, map?: CanvasTexture) =>
      new MeshBasicMaterial({
        color: map ? 0xffffff : this.accent,
        map,
        transparent: true,
        opacity,
        blending: this.glow > 0.5 ? AdditiveBlending : NormalBlending,
        depthWrite: false,
        toneMapped: false,
        side: DoubleSide,
        // One colour, so the order of its faces can't show: drawn in two passes
        // (three.js's default), it looked its shader up again twice a frame.
        forceSinglePass: true,
      });
    this.hoverField.position.y = bottom - 0.03;
    for (let i = 0; i < 3; i++) {
      const ring = new Mesh(new TorusGeometry(0.32 - i * 0.075, 0.017, 8, 64), glowMaterial(0.8));
      ring.rotation.x = Math.PI / 2;
      this.rings.push(ring);
      this.hoverField.add(ring);
    }
    this.hoverGlow = new Mesh(new CircleGeometry(0.44, 48), glowMaterial(1, radialGlow()));
    this.hoverGlow.rotation.x = -Math.PI / 2;
    // The pale disc under the rings is off by the owner's choice: the rings
    // alone are the hover field. Kept built so turning it back on is one line.
    this.hoverGlow.visible = false;
    this.hoverField.add(this.hoverGlow);
    this.rig.add(this.hoverField);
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

    // Hover rings: they pulse, turn and spread further apart with more thrust.
    const thrust = clamp(this.thrust) * power * (1 - this.seated);
    const strength = Math.min(1, thrust * 2) * (0.45 + 0.55 * this.glow);
    this.hoverField.visible = thrust > 0.02;
    this.rings.forEach((ring, i) => {
      const pulse = Math.sin(time * 4 - i * 0.9);
      const s = 1 + 0.08 * pulse + thrust * 0.12;
      ring.scale.set(s, s, 1);
      ring.position.y = -i * (0.07 + thrust * 0.08);
      ring.rotation.z = time * (i % 2 ? -0.8 : 0.8);
      ring.material.opacity = (0.8 - i * 0.18) * (0.75 + 0.25 * pulse) * strength;
    });
    this.hoverGlow.position.y = -0.1 - thrust * 0.1;
    this.hoverGlow.material.opacity = 0.9 * strength;
    this.thrusterLight.intensity = thrust * 6 * (0.3 + 0.7 * this.glow);

    // The face smiles while waving.
    this.screen.happy = this.wave > 0.5;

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

    // Seated: both hands up on the steering wheel. Steering right lifts the
    // left hand and drops the right, as if turning the rim.
    if (wSeated > 0) {
      const steer = clamp(this.steer, -1, 1);
      const A = ARM_REACH;
      const drop = clamp(this.wheelDrop);
      for (const { side, upper, fore } of this.arms) {
        const lift = A.forward + A.dropForward * drop + side * steer * A.steer;
        upper.quaternion.multiply(
          this.q.setFromEuler(this.e.set(lift * wSeated, 0, -A.inward * side * wSeated)),
        );
        const elbow = A.elbow + A.dropElbow * drop;
        fore?.quaternion.multiply(this.q.setFromEuler(this.e.set(elbow * wSeated, 0, 0)));
      }
      // Lean into the bend.
      // Only away from the door: leaning towards it pushes the hip through the panel.
      this.rig.rotation.z += -Math.min(steer, 0) * 0.12 * wSeated;
    }

    // At the touch screen: the robot's left hand (side +1, on the viewer's
    // right when it faces us) swipes; the right hand rests by the edge.
    const wConsole = clamp(this.console) * (1 - wSeated);
    if (wConsole > 0) {
      const r = CONSOLE_REACH;
      const across = (1 - clamp(this.swipe, -1, 1)) / 2;
      const touch = clamp(this.touch);
      const up = clamp(this.swipeUp, -1, 1);
      this.rig.getWorldQuaternion(this.rigWorld);
      for (const { side, upper, fore } of this.arms) {
        const swiping = side > 0;
        const forward = swiping ? r.forward + r.touchForward * touch + r.upForward * up : r.restForward;
        const inward = swiping ? -r.out : r.restInward;
        const elbow = swiping ? r.elbow + r.touchElbow * touch + r.upElbow * up : r.restElbow;
        upper.quaternion.multiply(
          this.q.setFromEuler(this.e.set(forward * wConsole, 0, -inward * side * wConsole)),
        );
        if (swiping && upper.parent) {
          // The body's up, in the shoulder's space: turning about it sweeps
          // the raised arm sideways in front of the chest.
          upper.parent.getWorldQuaternion(this.q).invert();
          this.v.copy(this.up).applyQuaternion(this.rigWorld).applyQuaternion(this.q).normalize();
          const sweep = lerp(r.sweepRight, r.sweepLeft, across) * wConsole;
          upper.quaternion.premultiply(this.q.setFromAxisAngle(this.v, sweep));
        }
        fore?.quaternion.multiply(this.q.setFromEuler(this.e.set(elbow * wConsole, 0, 0)));
      }
    }

    // Head: droops when off, turns and tilts on request.
    this.droop = damp(this.droop, (1 - power) * 0.5, 6, dt);
    this.headYawNow = damp(this.headYawNow, this.headYaw, 4, dt);
    this.headPitchNow = damp(this.headPitchNow, this.headPitch, 4, dt);
    this.head?.quaternion.multiply(
      // Turn, then nod about the turned head, so looking up stays a nod
      // even with the head turned far round.
      this.q.setFromEuler(this.headEuler.set(this.droop + this.headPitchNow, this.headYawNow, 0)),
    );
  }

  headTop(out: Vector3) {
    return this.headMarker.getWorldPosition(out);
  }

  /** Recolours the hover rings and thruster light (the face reads the palette as it draws). */
  setAccent() {
    this.accent = hexNumber(scenePalette().accent);
    for (const ring of this.rings) ring.material.color.setHex(this.accent);
    this.thrusterLight.color.setHex(this.accent);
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
