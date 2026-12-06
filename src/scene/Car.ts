import {
  AdditiveBlending,
  BoxGeometry,
  CanvasTexture,
  CylinderGeometry,
  DoubleSide,
  Group,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  SRGBColorSpace,
  type Texture,
  TorusGeometry,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { disposeTree } from "./dispose";
import { clamp, damp, springTo, type Spring } from "./math";
import { hexNumber, mixHex, scenePalette } from "./palette";
import { CORNER_RADIUS } from "./townLayout";
import { radialGlow } from "./textures";

/** Brightness of the lit trim: bright neon in glowing palettes, a soft light otherwise. */
const glowLevel = () => 0.5 + 1.7 * scenePalette().glow;

/** Length of the model car's body, in car units (the built-in car is 2.5 long). */
const MODEL_LENGTH = 2.6;
/**
 * The model's roof is cut away above the beltline and behind the top of the
 * windshield (model units; the model faces +z), turning it into an open-top
 * so the robot shows from the side.
 */
const BELT_Y = 0.66;
const ROOF_CUT_Z = 0.22;
/**
 * The model's colours come from an 8 × 4 grid of palette cells. Its green
 * paint and grey trim are repainted in the accent's deep shade and a dark
 * gray tinted with it (each cell shades from top to bottom), read from the
 * palette each time, so the car follows the accent.
 */
const paintCells = (): { col: number; row: number; top: string; bottom: string }[] => {
  const { accentDim } = scenePalette();
  return [
    { col: 3, row: 1, top: mixHex(accentDim, "#000000", 0.15), bottom: mixHex(accentDim, "#000000", 0.6) },
    { col: 3, row: 2, top: mixHex("#2c3138", accentDim, 0.14), bottom: mixHex("#12161b", accentDim, 0.1) },
  ];
};

/** The interior and trim colours, dark grays tinted with the accent. */
const cabinColors = () => {
  const { accentDim } = scenePalette();
  return {
    trim: hexNumber(mixHex("#11161c", accentDim, 0.1)),
    cloth: hexNumber(mixHex("#1b2229", accentDim, 0.18)),
    rim: hexNumber(mixHex("#2e353e", accentDim, 0.18)),
    paint: hexNumber(mixHex(accentDim, "#000000", 0.3)),
  };
};
/** Steering-wheel turn and front-wheel angle at full lock, in radians. */
const WHEEL_LOCK = 1.7;
/** How far the steering column tips down at its dashboard hinge when the car stops, in radians. */
const WHEEL_DROP = 0.65;
/** Front-wheel angle at full lock: the tyre stays inside its arch. */
const TYRE_LOCK = 0.3;

/** Loads the car model (Kenney Car Kit's sports hatchback, CC0). */
export function loadCarModel(
  url: string,
  onProgress?: (event: ProgressEvent) => void,
): Promise<GLTF> {
  return new GLTFLoader().loadAsync(url, onProgress);
}

/** Cuts the roof out of the body in the fragment shader, from the body's own vertex positions. */
function openTop(material: MeshStandardMaterial) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vCarLocal;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvCarLocal = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vCarLocal;")
      .replace(
        "#include <clipping_planes_fragment>",
        `if (vCarLocal.y > ${BELT_Y.toFixed(3)} && vCarLocal.z < ${ROOF_CUT_Z.toFixed(3)}) discard;
#include <clipping_planes_fragment>`,
      );
  };
  material.customProgramCacheKey = () => "car-open-top";
}

type Colormap = CanvasImageSource & { width: number; height: number };

/** Draws the colormap with its paint cells in the accent (see paintCells). */
function paintColormap(canvas: HTMLCanvasElement, image: Colormap) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.drawImage(image, 0, 0);
  const w = image.width / 8;
  const h = image.height / 4;
  for (const { col, row, top, bottom } of paintCells()) {
    const gradient = ctx.createLinearGradient(0, row * h, 0, (row + 1) * h);
    gradient.addColorStop(0, top);
    gradient.addColorStop(1, bottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(col * w, row * h, w, h);
  }
}

/** Swaps the colormap for a canvas copy painted in the accent; `recolour` paints it again. */
function repaint(map: Texture): { texture: Texture; recolour: () => void } {
  const image = map.image as Colormap;
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  paintColormap(canvas, image);
  const texture = new CanvasTexture(canvas);
  const recolour = () => {
    paintColormap(canvas, image);
    texture.needsUpdate = true;
  };
  texture.flipY = map.flipY;
  texture.colorSpace = SRGBColorSpace;
  texture.magFilter = map.magFilter;
  texture.minFilter = map.minFilter;
  texture.wrapS = map.wrapS;
  texture.wrapT = map.wrapT;
  // The image itself stays (recolour draws from it); only the GPU copy goes.
  map.dispose();
  return { texture, recolour };
}

/**
 * The car, facing -z: the Kenney hatchback with its roof cut off when the
 * model loaded, otherwise a built-in open-top two-seater. `seat` marks where
 * the robot sits (its rotation turns the robot to face down the road). The
 * wheels roll and steer, the steering wheel turns with the bends, and the body
 * pitches as it speeds up and brakes, leans in bends and sinks when the robot drops in.
 */
export class Car {
  readonly group = new Group();
  readonly seat = new Object3D();

  private readonly body = new Group();
  private readonly wheels: Object3D[] = [];
  private readonly frontWheels: Object3D[] = [];
  /** Turns about its local z axis; positive is anticlockwise as the driver sees it. */
  private readonly steeringWheel = new Group();
  /** The steering column's hinge at the dashboard (the built-in car has none). */
  private readonly wheelHinge = new Group();
  private wheelRadius = 0.28;
  /** +1 when the wheels' spin axis points the car's +x, -1 when the model turned them round. */
  private spinSign = 1;
  private readonly pitchSpring: Spring = { x: 0, v: 0 };
  /** Smoothed acceleration along the road. */
  private accel = 0;
  private roll = 0;
  private steer = 0;
  private lastSpeed = 0;
  private sink = 0;
  private sinkVelocity = 0;

  constructor(model?: GLTF) {
    this.group.add(this.body);
    let built = false;
    if (model) {
      try {
        this.buildFromModel(model);
        built = true;
      } catch (error) {
        console.warn("Car model is unusable; using the built-in car.", error);
        this.body.clear();
        this.group.clear();
        this.group.add(this.body);
        this.wheels.length = 0;
        this.frontWheels.length = 0;
      }
    }
    if (!built) this.buildBuiltIn();
    this.addGlow();
    this.body.add(this.seat);
  }

  private headlights: MeshBasicMaterial | null = null;
  /** Repaints the model's paint cells in the current accent. */
  private recolourPaint: (() => void) | null = null;
  /** Materials coloured from the accent, by which of cabinColors() they take. */
  private readonly tinted: { material: MeshStandardMaterial; key: keyof ReturnType<typeof cabinColors> }[] = [];

  private tint<M extends MeshStandardMaterial>(material: M, key: keyof ReturnType<typeof cabinColors>): M {
    this.tinted.push({ material, key });
    return material;
  }

  /** Takes up a new accent (scenePalette()): the paint, trim and interior. */
  recolour() {
    this.recolourPaint?.();
    const colors = cabinColors();
    for (const { material, key } of this.tinted) material.color.setHex(colors[key]);
  }

  /**
   * `speed` in world units per second; `turn` is how fast the car is turning,
   * in radians per second (positive = right). The wheels steer by the bend's
   * curve (turn over speed), so scrolling fast never steers harder; the body
   * leans out of the bend.
   */
  update(dt: number, speed: number, time: number, turn = 0) {
    const spin = (speed * dt) / this.wheelRadius;
    for (const wheel of this.wheels) wheel.rotation.x -= spin * this.spinSign;

    // Full lock on the tightest corner (CORNER_RADIUS); a floor on the speed
    // keeps a creeping car's jitter from flicking the wheels.
    const curve = Math.abs(speed) > 0.3 ? turn / Math.max(Math.abs(speed), 1.5) : 0;
    this.steer = damp(this.steer, clamp(curve * CORNER_RADIUS, -1, 1), 5, dt);
    for (const wheel of this.frontWheels) wheel.rotation.y = -this.steer * TYRE_LOCK;
    this.steeringWheel.rotation.z = -this.steer * WHEEL_LOCK;

    // Body pitch like a modern car's suspension: the nose lifts a touch when
    // pulling away and dips when braking, then settles without wobbling.
    const accel = dt > 0 ? (speed - this.lastSpeed) / dt : 0;
    this.lastSpeed = speed;
    this.accel = damp(this.accel, accel, 4, dt);
    springTo(this.pitchSpring, clamp(this.accel * 0.003, -0.02, 0.02), 6, dt);
    // A slight lean out of the bend, by the bend's curve (not how fast the car
    // turns, which grows with a fast scroll) and small: the low-poly arches
    // sit close over the tyres.
    this.roll = damp(this.roll, clamp(curve * 0.25, -0.025, 0.025), 6, dt);

    // Suspension: a well-damped spring the robot's landing knocks down.
    this.sinkVelocity += (-60 * this.sink - 11 * this.sinkVelocity) * dt;
    this.sink += this.sinkVelocity * dt;

    // A faint, slow sway from the road while moving; still when stopped.
    const moving = clamp(speed / 8);
    const road = Math.sin(time * 6.5) * 0.004 * moving;
    this.body.rotation.x = this.pitchSpring.x;
    this.body.rotation.z = this.roll;
    // Tilting lowers one corner of the body: lift it by as much, so an arch
    // never comes down over its tyre.
    const tilt = Math.abs(this.roll) * 0.5 + Math.abs(this.pitchSpring.x) * MODEL_LENGTH * 0.5;
    this.body.position.y = road + Math.max(0, tilt) + this.sink;
  }

  /**
   * Tips the steering wheel down towards the dashboard, 0 (driving) … 1
   * (stopped), clear of the driver's head as it turns to the camera.
   */
  dropWheel(amount: number) {
    this.wheelHinge.rotation.x = WHEEL_DROP * clamp(amount);
  }

  /** Knocks the suspension: positive pushes the body down (the robot landing in the seat). */
  bump(strength: number) {
    this.sinkVelocity -= strength * 1.2;
  }

  /** How far the car is steering, -1 (full left) … 1 (full right), smoothed. */
  get steering() {
    return this.steer;
  }

  dispose() {
    disposeTree(this.group);
  }

  // ── Builds ───────────────────────────────────────────────

  private buildFromModel(model: GLTF) {
    const scene = model.scene;
    const bodyMesh = scene.getObjectByName("body");
    const wheelNodes = ["front-left", "front-right", "back-left", "back-right"].map((id) =>
      scene.getObjectByName(`wheel-${id}`),
    );
    if (!(bodyMesh instanceof Mesh) || wheelNodes.some((node) => !node)) {
      throw new Error("Car model is missing its body or a wheel");
    }

    // The model faces +z: turn it round to face -z and scale it to MODEL_LENGTH.
    bodyMesh.geometry.computeBoundingBox();
    const box = bodyMesh.geometry.boundingBox!;
    const scale = MODEL_LENGTH / (box.max.z - box.min.z);
    const holder = () => {
      const group = new Group();
      group.rotation.y = Math.PI;
      group.scale.setScalar(scale);
      return group;
    };
    const bodyHolder = holder();
    const wheelHolder = holder();
    this.body.add(bodyHolder);
    this.group.add(wheelHolder);

    const material = (bodyMesh.material as MeshStandardMaterial).clone();
    (bodyMesh.material as Material).dispose();
    if (material.map) {
      const painted = repaint(material.map);
      material.map = painted.texture;
      this.recolourPaint = painted.recolour;
    }
    material.roughness = 0.42;
    material.metalness = 0.05;
    material.envMapIntensity = 0.8;
    material.side = DoubleSide;
    openTop(material);
    bodyMesh.material = material;
    bodyHolder.add(bodyMesh);

    for (const [i, node] of wheelNodes.entries()) {
      const wheel = node!;
      wheel.rotation.order = "YXZ";
      wheelHolder.add(wheel);
      this.wheels.push(wheel);
      if (i < 2) this.frontWheels.push(wheel);
    }
    // The holder's half turn reverses the wheels' x axis.
    this.spinSign = -1;
    const wheelBox = (wheelNodes[0] as Mesh).geometry;
    wheelBox.computeBoundingBox();
    this.wheelRadius = (wheelBox.boundingBox!.max.y || 0.3) * scale;

    // Cabin, in car units: the body's floor is at y = 0.14 and the belt at y ≈ 0.74.
    this.buildCabin({
      seatX: 0.27,
      seatY: 0.74,
      seatZ: 0.32,
      dashZ: -0.42,
      beltY: 0.74,
      wheel: { x: 0.17, y: 0.78, z: 0, radius: 0.12 },
    });
  }

  /** Seats, a dashboard and a steering wheel inside the open body. Right-hand drive, like a Witz. */
  private buildCabin(at: {
    seatX: number;
    seatY: number;
    seatZ: number;
    dashZ: number;
    beltY: number;
    wheel: { x: number; y: number; z: number; radius: number };
  }) {
    const colors = cabinColors();
    const trim = this.tint(new MeshStandardMaterial({ color: colors.trim, roughness: 0.7, metalness: 0.2 }), "trim");
    const cloth = this.tint(new MeshStandardMaterial({ color: colors.cloth, roughness: 0.85 }), "cloth");
    const accent = hexNumber(scenePalette().accent);
    const glow = new MeshStandardMaterial({
      color: accent,
      emissive: accent,
      emissiveIntensity: glowLevel(),
      toneMapped: false,
    });
    const add = (mesh: Mesh, x: number, y: number, z: number) => {
      mesh.position.set(x, y, z);
      this.body.add(mesh);
      return mesh;
    };

    add(new Mesh(new BoxGeometry(1.06, 0.04, 1.75), trim), 0, at.seatY - 0.2, 0.3);
    add(new Mesh(new RoundedBoxGeometry(1.1, 0.16, 0.34, 3, 0.05), trim), 0, at.beltY - 0.04, at.dashZ);
    add(new Mesh(new BoxGeometry(0.5, 0.012, 0.03), glow), -0.18, at.beltY + 0.045, at.dashZ + 0.15);

    for (const side of [-1, 1]) {
      const x = side * at.seatX;
      add(new Mesh(new RoundedBoxGeometry(0.42, 0.12, 0.42, 3, 0.05), cloth), x, at.seatY - 0.12, at.seatZ);
      // Low sporty backs, set well back, and no headrests: the robot's head
      // turns to the camera when the car stops, and the back of it reaches
      // past the cushion.
      const back = add(new Mesh(new RoundedBoxGeometry(0.42, 0.24, 0.1, 3, 0.05), cloth), x, at.seatY - 0.02, at.seatZ + 0.36);
      back.rotation.x = -0.32;
    }

    // Steering wheel where the robot's hands rest (see ModelRobot's ARM_REACH), on
    // a column to the dashboard, its face tilted up towards the driver. The
    // column hinges at the dashboard, so the wheel can drop out of the way
    // when the car stops (`dropWheel`).
    const rimMaterial = this.tint(
      new MeshStandardMaterial({ color: cabinColors().rim, roughness: 0.5, metalness: 0.3 }),
      "rim",
    );
    this.wheelHinge.position.set(at.wheel.x, at.wheel.y, at.dashZ);
    this.body.add(this.wheelHinge);
    const column = new Group();
    column.position.set(0, 0, at.wheel.z - at.dashZ);
    column.rotation.x = -0.45;
    const radius = at.wheel.radius;
    const rim = new Mesh(new TorusGeometry(radius, 0.02, 10, 36), rimMaterial);
    const spoke = new Mesh(new BoxGeometry(radius * 1.9, 0.028, 0.02), rimMaterial);
    const lower = new Mesh(new BoxGeometry(0.028, radius, 0.02), rimMaterial);
    lower.position.y = -radius / 2;
    const hub = new Mesh(new CylinderGeometry(0.04, 0.04, 0.03, 18), glow);
    hub.rotation.x = Math.PI / 2;
    this.steeringWheel.add(rim, spoke, lower, hub);
    const reach = Math.max(0.1, at.wheel.z - at.dashZ);
    const shaft = new Mesh(new CylinderGeometry(0.022, 0.022, reach, 10), trim);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.z = -reach / 2;
    column.add(this.steeringWheel, shaft);
    this.wheelHinge.add(column);

    this.seat.position.set(at.seatX, at.seatY, at.seatZ - 0.02);
    this.seat.rotation.y = Math.PI;
  }

  /** The open-top two-seater used when the model can't be loaded. */
  private buildBuiltIn() {
    const paint = this.tint(
      new MeshPhysicalMaterial({
        color: cabinColors().paint,
        roughness: 0.34,
        metalness: 0.2,
        clearcoat: 0.7,
        clearcoatRoughness: 0.12,
        envMapIntensity: 0.6,
      }),
      "paint",
    );
    const white = new MeshPhysicalMaterial({ color: 0xeef4ff, roughness: 0.3, clearcoat: 1 });
    const dark = this.tint(new MeshStandardMaterial({ color: cabinColors().trim, roughness: 0.6, metalness: 0.3 }), "trim");
    const tire = new MeshStandardMaterial({ color: 0x070b16, roughness: 0.9 });
    const glow = (color: number) =>
      new MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: glowLevel(),
        toneMapped: false,
      });
    const cyan = glow(hexNumber(scenePalette().accent));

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
    const column = new Group();
    column.position.set(0, 0.98, -0.16);
    column.rotation.x = 0.5;
    this.steeringWheel.add(new Mesh(new TorusGeometry(0.13, 0.025, 8, 28), dark));
    this.steeringWheel.add(new Mesh(new BoxGeometry(0.24, 0.025, 0.02), dark));
    column.add(this.steeringWheel);
    this.body.add(column);

    for (const side of [-1, 1]) {
      add(new Mesh(new BoxGeometry(0.26, 0.09, 0.04), glow(0xe8f6ff)), side * 0.42, 0.56, -1.25);
      add(new Mesh(new BoxGeometry(0.3, 0.08, 0.04), glow(0xff3b6b)), side * 0.42, 0.6, 1.25);
    }
    add(new Mesh(new BoxGeometry(0.5, 0.03, 0.03), cyan), 0, 0.6, 1.25);

    for (const x of [-0.66, 0.66]) {
      for (const z of [-0.82, 0.82]) {
        const holder = new Group();
        holder.rotation.order = "YXZ";
        holder.position.set(x, this.wheelRadius, z);
        const rubber = new Mesh(new CylinderGeometry(this.wheelRadius, this.wheelRadius, 0.24, 24), tire);
        rubber.rotation.z = Math.PI / 2;
        const hub = new Mesh(new TorusGeometry(0.16, 0.022, 8, 24), cyan);
        hub.rotation.y = Math.PI / 2;
        hub.position.x = Math.sign(x) * 0.125;
        holder.add(rubber, hub);
        this.wheels.push(holder);
        if (z < 0) this.frontWheels.push(holder);
        this.group.add(holder);
      }
    }

    this.seat.position.set(0, 0.86, 0.1);
    this.seat.rotation.y = Math.PI;
  }

  /** Neon underglow and the headlight pool on the road. */
  private addGlow() {
    const pool = (color: string, strength: number, w: number, l: number, z: number) => {
      const material = new MeshBasicMaterial({
          map: radialGlow(color, strength),
          transparent: true,
          depthWrite: false,
          blending: AdditiveBlending,
          toneMapped: false,
      });
      const mesh = new Mesh(new PlaneGeometry(w, l), material);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(0, 0.02, z);
      this.group.add(mesh);
      return material;
    };
    // The underglow is neon only; every palette keeps the headlight pool.
    const { accent, glow } = scenePalette();
    if (glow > 0) pool(accent, 0.7 * glow, 2.2, 3.4, 0);
    this.headlights = pool("#c8f0ff", 0.35, 2.8, 6.5, -4.4);
  }

  /**
   * The headlights' pool on the road shows only as it gets dark (0 by day …
   * 1 at night); off the map (no time of day) it stays on.
   */
  setNight(night: number, onMap: number) {
    if (!this.headlights) return;
    const dark = night <= 0.25 ? 0 : night >= 0.7 ? 1 : ((night - 0.25) / 0.45) ** 2 * (3 - (2 * (night - 0.25)) / 0.45);
    this.headlights.opacity = 1 - onMap * (1 - dark);
  }
}
