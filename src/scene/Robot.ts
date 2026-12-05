import {
  AdditiveBlending,
  CapsuleGeometry,
  ConeGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  PointLight,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { disposeTree } from "./dispose";
import { FaceScreen, type FaceStyle } from "./FaceScreen";
import { clamp, damp, lerp } from "./math";
import { hexNumber, scenePalette } from "./palette";
import type { TourRobot } from "./TourRobot";

/**
 * The swiping arm at the touch screen: raised forward (x), slightly out (z),
 * then turned about the vertical (y) from `right` (finger at the viewer's
 * right edge) to `left`. The arm is short and the body round, so the sweep
 * stays in front of its own side (any further in and the arm sinks into the
 * body); the fingertip glow carries the swipe across the rest of the screen.
 * `touch` lowers it onto the glass.
 */
const SWEEP = { forward: -1.3, out: 0.5, right: 0.3, left: -0.3, touch: 0.12 };
const SHOULDER_OFFSET = 0.47;

/**
 * A small hovering robot built from primitives, with a screen for a face.
 * Used when the robot model can't be loaded. The director sets the root
 * transform; the robot animates its own limbs, thruster and lights from a few
 * high-level controls (power, thrust, wave, present, seated, headYaw).
 */
export class Robot implements TourRobot {
  readonly root = new Group();
  readonly screen: FaceScreen;

  /** 0 = shut down (lights off, head drooped) … 1 = running. */
  power = 1;
  /** Thruster strength, 0..1. */
  thrust = 0.45;
  /** Weights for poses, 0..1. */
  wave = 0;
  present = 0;
  seated = 0;
  /** Head turn in radians; π looks backwards (used while driving). */
  headYaw = 0;
  /** Steering while seated, -1 … 1. */
  steer = 0;
  wheelDrop = 0;
  console = 0;
  swipe = 1;
  touch = 0;
  headPitch = 0;

  private readonly rig = new Group();
  private readonly head = new Group();
  private readonly armLeft = new Group();
  private readonly armRight = new Group();
  private readonly flame = new Group();
  private readonly flameMaterials: MeshBasicMaterial[] = [];
  private readonly glowMaterials: MeshStandardMaterial[] = [];
  private readonly accent = hexNumber(scenePalette().accent);
  /** Brightness of the lit trim: bright neon in glowing palettes, a soft light otherwise. */
  private readonly glowLevel = 0.6 + 1.8 * scenePalette().glow;
  private readonly thrusterLight = new PointLight(this.accent, 0, 3.2, 2);
  private headYawNow = 0;
  private headPitchNow = 0;
  private droop = 0;

  constructor(faceUrl: string, monoFont: string, faceStyle: FaceStyle = "photo") {
    this.screen = new FaceScreen(faceUrl, monoFont, { style: faceStyle });
    this.root.add(this.rig);

    const shell = new MeshPhysicalMaterial({
      color: 0xeef4ff,
      roughness: 0.32,
      metalness: 0.05,
      clearcoat: 1,
      clearcoatRoughness: 0.18,
    });
    const dark = new MeshStandardMaterial({ color: 0x14213f, roughness: 0.38, metalness: 0.65 });
    const glass = new MeshPhysicalMaterial({
      color: 0x040b1c,
      roughness: 0.12,
      metalness: 0.2,
      clearcoat: 1,
    });
    const glow = () => {
      const material = new MeshStandardMaterial({
        color: this.accent,
        emissive: this.accent,
        emissiveIntensity: this.glowLevel,
        toneMapped: false,
      });
      this.glowMaterials.push(material);
      return material;
    };

    // ── Head ────────────────────────────────────────────────
    this.head.position.y = 0.74;
    this.rig.add(this.head);

    this.head.add(new Mesh(new RoundedBoxGeometry(1.02, 0.8, 0.72, 6, 0.22), shell));

    const bezel = new Mesh(new RoundedBoxGeometry(0.86, 0.63, 0.06, 4, 0.11), glass);
    bezel.position.z = 0.345;
    this.head.add(bezel);

    const display = new Mesh(
      new PlaneGeometry(0.8, 0.6),
      new MeshBasicMaterial({ map: this.screen.texture, transparent: true, toneMapped: false }),
    );
    display.position.z = 0.381;
    this.head.add(display);

    for (const side of [-1, 1]) {
      const ear = new Mesh(new CylinderGeometry(0.13, 0.13, 0.1, 24), dark);
      ear.rotation.z = Math.PI / 2;
      ear.position.x = side * 0.54;
      const ring = new Mesh(new TorusGeometry(0.1, 0.018, 8, 32), glow());
      ring.rotation.y = Math.PI / 2;
      ring.position.x = side * 0.595;
      this.head.add(ear, ring);
    }

    const antenna = new Mesh(new CylinderGeometry(0.018, 0.022, 0.28, 8), dark);
    antenna.position.y = 0.54;
    const tip = new Mesh(new SphereGeometry(0.058, 16, 12), glow());
    tip.position.y = 0.7;
    this.head.add(antenna, tip);

    // ── Neck and body ───────────────────────────────────────
    const neck = new Mesh(new CylinderGeometry(0.12, 0.15, 0.16, 20), dark);
    neck.position.y = 0.36;
    this.rig.add(neck);

    const body = new Mesh(new SphereGeometry(0.5, 40, 28), shell);
    body.scale.set(0.92, 0.8, 0.78);
    this.rig.add(body);

    const band = new Mesh(new TorusGeometry(0.44, 0.03, 10, 48), dark);
    band.rotation.x = Math.PI / 2;
    band.scale.set(1, 0.86, 1);
    band.position.y = -0.06;
    this.rig.add(band);

    const chest = new Mesh(new CylinderGeometry(0.095, 0.095, 0.04, 28), glow());
    chest.rotation.x = Math.PI / 2;
    chest.position.set(0, 0.07, 0.375);
    this.rig.add(chest);

    // ── Arms (pivot at the shoulder, hanging down) ──────────
    for (const [arm, side] of [
      [this.armLeft, -1],
      [this.armRight, 1],
    ] as const) {
      arm.position.set(side * SHOULDER_OFFSET, 0.13, 0);
      const upper = new Mesh(new CapsuleGeometry(0.078, 0.26, 6, 14), shell);
      upper.position.y = -0.2;
      const hand = new Mesh(new SphereGeometry(0.1, 20, 14), dark);
      hand.position.y = -0.41;
      arm.add(upper, hand);
      this.rig.add(arm);
    }

    // ── Thruster ────────────────────────────────────────────
    const nozzle = new Mesh(new CylinderGeometry(0.16, 0.23, 0.2, 28), dark);
    nozzle.position.y = -0.44;
    const nozzleRing = new Mesh(new TorusGeometry(0.2, 0.022, 8, 40), glow());
    nozzleRing.rotation.x = Math.PI / 2;
    nozzleRing.position.y = -0.54;
    this.rig.add(nozzle, nozzleRing);

    // Flame: cones pointing down from the nozzle; scaling the group lengthens it.
    this.flame.position.y = -0.55;
    for (const [radius, length, color, opacity] of [
      [0.16, 0.75, 0x37d2ff, 0.55],
      [0.08, 0.45, 0xe6fbff, 0.9],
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
    this.thrusterLight.position.y = -0.9;
    this.rig.add(this.thrusterLight);
  }

  update(dt: number, time: number) {
    const power = clamp(this.power);
    this.screen.happy = this.wave > 0.5;
    this.screen.update(dt, time);

    // Bob gently while hovering; sit still in the car.
    const hover = (1 - this.seated) * power;
    this.rig.position.y = Math.sin(time * 2.1) * 0.05 * hover;
    this.rig.rotation.z = Math.sin(time * 1.3) * 0.03 * hover;

    // Lights: antenna pulses, everything dims when powered down.
    const pulse = 0.75 + 0.25 * Math.sin(time * 3.2);
    for (const material of this.glowMaterials) material.emissiveIntensity = this.glowLevel * power * pulse;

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

    // Head: droops when off, turns on request.
    this.droop = damp(this.droop, (1 - power) * 0.5, 6, dt);
    this.headYawNow = damp(this.headYawNow, this.headYaw, 4, dt);
    this.headPitchNow = damp(this.headPitchNow, this.headPitch, 4, dt);
    // Turn, then nod about the turned head.
    this.head.rotation.order = "YXZ";
    this.head.rotation.set(this.droop + this.headPitchNow + this.seated * 0.06, this.headYawNow, 0);

    // Arms: rest → present → wave, then seated (hands on the wheel) on top.
    const wiggle = Math.sin(time * 11) * 0.34;
    let rightZ = lerp(0.22, 1.5, this.present);
    rightZ = lerp(rightZ, 2.55 + wiggle, this.wave);
    let leftZ = lerp(-0.22, -0.4, this.present);
    let rightX = 0;
    let leftX = 0;
    // At the touch screen: the arm on the viewer's right (armRight, at +x)
    // reaches forward over the screen and sweeps sideways from the shoulder,
    // in front of the body, as the finger swipes; the other arm rests.
    const onConsole = clamp(this.console) * (1 - this.seated);
    const across = (1 - clamp(this.swipe, -1, 1)) / 2;
    const s = SWEEP;
    rightZ = lerp(rightZ, s.out, onConsole);
    leftZ = lerp(leftZ, -0.18, onConsole);
    rightX = lerp(rightX, s.forward + s.touch * clamp(this.touch), onConsole);
    leftX = lerp(leftX, -0.6, onConsole);
    const sweepY = lerp(s.right, s.left, across) * onConsole;
    // Pull the shoulders in when seated so both arms stay inside the door.
    const shoulder = lerp(SHOULDER_OFFSET, 0.18, this.seated);
    this.armRight.position.x = shoulder;
    this.armLeft.position.x = -shoulder;
    rightZ = lerp(rightZ, 0.12, this.seated);
    leftZ = lerp(leftZ, -0.12, this.seated);
    // Hands on the wheel, lower when it has dropped (the car stopped).
    const wheelX = -1.15 + 0.6 * clamp(this.wheelDrop);
    rightX = lerp(rightX, wheelX, this.seated);
    leftX = lerp(leftX, wheelX, this.seated);
    // Hands on the wheel: both arms swing round together as it steers.
    const steerTwist = this.steer * 0.35;
    rightZ += steerTwist;
    leftZ += steerTwist;
    const droopArms = (1 - power) * 0.15;
    // Y before X: the sweep turns the forward-raised arm about the vertical.
    this.armRight.rotation.order = "YXZ";
    this.armRight.rotation.set(rightX, sweepY, damp(this.armRight.rotation.z, rightZ - droopArms, 10, dt));
    this.armLeft.rotation.set(leftX, 0, damp(this.armLeft.rotation.z, leftZ + droopArms, 10, dt));
  }

  /** World position just above the antenna, for the speech bubble. */
  headTop(out: Vector3) {
    return this.head.localToWorld(out.set(0, 0.8, 0));
  }

  /** World position of the middle of the face screen. */
  screenCentre(out: Vector3) {
    return this.head.localToWorld(out.set(0, 0, 0.39));
  }

  dispose() {
    disposeTree(this.root);
  }
}
