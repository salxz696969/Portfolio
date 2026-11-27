import {
  AdditiveBlending,
  BoxGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  TorusGeometry,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { disposeTree } from "./dispose";
import { clamp, damp } from "./math";
import { radialGlow } from "./textures";

const WHEEL_RADIUS = 0.28;

/**
 * An open-top two-seater, facing -z. `seat` marks where the robot sits; its
 * rotation turns the robot to face down the road.
 */
export class Car {
  readonly group = new Group();
  readonly seat = new Object3D();

  private readonly body = new Group();
  private readonly wheels: Group[] = [];
  private pitch = 0;
  private roll = 0;
  private lastSpeed = 0;

  constructor() {
    const paint = new MeshPhysicalMaterial({
      color: 0x0565b8,
      roughness: 0.34,
      metalness: 0.2,
      clearcoat: 0.7,
      clearcoatRoughness: 0.12,
      envMapIntensity: 0.6,
    });
    const white = new MeshPhysicalMaterial({ color: 0xeef4ff, roughness: 0.3, clearcoat: 1 });
    const dark = new MeshStandardMaterial({ color: 0x0b1428, roughness: 0.6, metalness: 0.3 });
    const tire = new MeshStandardMaterial({ color: 0x070b16, roughness: 0.9 });
    const glow = (color: number) =>
      new MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 2.2,
        toneMapped: false,
      });
    const cyan = glow(0x00c7ff);

    this.group.add(this.body);
    const add = (mesh: Mesh, x: number, y: number, z: number) => {
      mesh.position.set(x, y, z);
      this.body.add(mesh);
      return mesh;
    };

    add(new Mesh(new RoundedBoxGeometry(1.36, 0.46, 2.5, 4, 0.18), paint), 0, 0.5, 0);
    add(new Mesh(new RoundedBoxGeometry(1.2, 0.14, 0.82, 3, 0.06), paint), 0, 0.76, -0.76);
    add(new Mesh(new RoundedBoxGeometry(1.2, 0.16, 0.6, 3, 0.06), paint), 0, 0.77, 0.88);
    add(new Mesh(new RoundedBoxGeometry(1.08, 0.1, 0.95, 2, 0.04), dark), 0, 0.73, 0.08);
    add(new Mesh(new BoxGeometry(0.24, 0.012, 0.8), white), 0, 0.837, -0.76);
    add(new Mesh(new BoxGeometry(0.24, 0.012, 0.58), white), 0, 0.857, 0.88);

    const windshield = add(
      new Mesh(
        new PlaneGeometry(1.06, 0.34),
        new MeshPhysicalMaterial({
          color: 0x9fe8ff,
          transparent: true,
          opacity: 0.28,
          roughness: 0,
          side: DoubleSide,
        }),
      ),
      0,
      0.97,
      -0.4,
    );
    windshield.rotation.x = 0.55;

    add(new Mesh(new RoundedBoxGeometry(0.62, 0.42, 0.12, 3, 0.05), dark), 0, 0.95, 0.44);
    const wheel = add(new Mesh(new TorusGeometry(0.13, 0.025, 8, 28), dark), 0, 0.98, -0.16);
    wheel.rotation.x = 0.5;

    for (const side of [-1, 1]) {
      add(new Mesh(new BoxGeometry(0.26, 0.09, 0.04), glow(0xe8f6ff)), side * 0.42, 0.56, -1.25);
      add(new Mesh(new BoxGeometry(0.3, 0.08, 0.04), glow(0xff3b6b)), side * 0.42, 0.6, 1.25);
    }
    add(new Mesh(new BoxGeometry(0.5, 0.03, 0.03), cyan), 0, 0.6, 1.25);

    for (const x of [-0.66, 0.66]) {
      for (const z of [-0.82, 0.82]) {
        const holder = new Group();
        holder.position.set(x, WHEEL_RADIUS, z);
        const rubber = new Mesh(new CylinderGeometry(WHEEL_RADIUS, WHEEL_RADIUS, 0.24, 24), tire);
        rubber.rotation.z = Math.PI / 2;
        const hub = new Mesh(new TorusGeometry(0.16, 0.022, 8, 24), cyan);
        hub.rotation.y = Math.PI / 2;
        hub.position.x = Math.sign(x) * 0.125;
        holder.add(rubber, hub);
        this.wheels.push(holder);
        this.group.add(holder);
      }
    }

    // Neon underglow and headlight pool on the road.
    const pool = (color: string, strength: number, w: number, l: number, z: number) => {
      const mesh = new Mesh(
        new PlaneGeometry(w, l),
        new MeshBasicMaterial({
          map: radialGlow(color, strength),
          transparent: true,
          depthWrite: false,
          blending: AdditiveBlending,
          toneMapped: false,
        }),
      );
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(0, 0.02, z);
      this.group.add(mesh);
    };
    pool("0, 199, 255", 0.7, 2.2, 3.4, 0);
    pool("200, 240, 255", 0.35, 2.8, 6.5, -4.4);

    this.seat.position.set(0, 0.86, 0.1);
    this.seat.rotation.y = Math.PI;
    this.body.add(this.seat);
  }

  /**
   * `speed` in world units per second; `turn` is how fast the car is turning,
   * in radians per second (positive = right), and makes the body lean out of the bend.
   */
  update(dt: number, speed: number, time: number, turn = 0) {
    for (const wheel of this.wheels) wheel.rotation.x -= (speed * dt) / WHEEL_RADIUS;
    const accel = dt > 0 ? (speed - this.lastSpeed) / dt : 0;
    this.lastSpeed = speed;
    this.pitch = damp(this.pitch, clamp(accel * 0.004, -0.05, 0.05), 5, dt);
    this.roll = damp(this.roll, clamp(turn * 0.09, -0.08, 0.08), 6, dt);
    this.body.rotation.x = this.pitch;
    this.body.rotation.z = this.roll;
    this.body.position.y = Math.sin(time * 14) * 0.012 * clamp(speed / 6);
  }

  dispose() {
    disposeTree(this.group);
  }
}
