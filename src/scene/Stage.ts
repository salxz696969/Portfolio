import {
  ACESFilmicToneMapping,
  BackSide,
  Color,
  DirectionalLight,
  Fog,
  HemisphereLight,
  Mesh,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  Texture,
  Vector3,
  WebGLRenderer,
  type Object3D,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { Daylight } from "./daylight";
import { scenePalette } from "./palette";
import { viewportHeight } from "./viewport";

export interface ScreenPoint {
  x: number;
  y: number;
  /** False when the point is behind the camera. */
  visible: boolean;
}

/** Layer of what is drawn on the top canvas, over every element of the page (the robot, outside the car). */
export const TOP_LAYER = 1;

/**
 * The near plane. Nothing comes nearer than the robot (about 10 units off),
 * and depth is ten times finer than from 0.1: seen from the drive's far
 * shots, paint and shadows a hundredth of a unit over the road flickered.
 */
const NEAR = 1;
const FOV = 35;
/** tan(half the vertical field of view) at zoom 1. */
export const TAN_HALF_FOV = Math.tan(((FOV / 2) * Math.PI) / 180);
/** Strength of the page's sky light and key light. */
const BASE_SKY = 1.1;
const BASE_KEY = 2.2;

/**
 * A sky round the camera in the fog's colour, solid below the horizon and
 * fading out above it, so the map's far edge (where the camera's far plane
 * cuts the ground off) melts into the page instead of ending in a line.
 */
function horizonHaze() {
  const material = new ShaderMaterial({
    uniforms: { color: { value: new Color() }, opacity: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec3 vDirection;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vDirection = world.xyz - cameraPosition;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 color;
      uniform float opacity;
      varying vec3 vDirection;
      void main() {
        float up = normalize(vDirection).y;
        gl_FragColor = vec4(color, opacity * (1.0 - smoothstep(-0.12, 0.16, up)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    side: BackSide,
    transparent: true,
    depthWrite: false,
    fog: false,
  });
  const mesh = new Mesh(new SphereGeometry(200, 32, 16), material);
  mesh.renderOrder = -10;
  mesh.frustumCulled = false;
  mesh.visible = false;
  return mesh;
}
const FOG_NEAR = 32;
const FOG_FAR = 96;
const DRIVE_FOG_NEAR = 60;
const DRIVE_FOG_FAR = 170;

/**
 * Renderer, camera and lights. The canvas covers the viewport, so viewport
 * pixels and camera-space positions convert with plain perspective maths.
 * The robot and the tech-stack ring are children of the camera and are placed
 * in camera space; the road and car live in world space.
 *
 * A second, transparent canvas over the whole page draws whatever is on
 * `TOP_LAYER` (the robot), so it flies over every element. Without a second
 * WebGL context, `hasTop` is false and everything stays on the main canvas.
 */
export class Stage {
  readonly canvas: HTMLCanvasElement;
  readonly renderer: WebGLRenderer;
  private readonly top: { canvas: HTMLCanvasElement; renderer: WebGLRenderer; environment: Texture } | null;
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(FOV, 1, NEAR, 220);
  width = 1;
  height = 1;

  private readonly environment: Texture;
  private readonly fog = new Fog(0x00102a, FOG_NEAR, FOG_FAR);
  private readonly haze = horizonHaze();
  private readonly hemisphere: HemisphereLight;
  private readonly key: DirectionalLight;
  /** The page's own lighting, which `setDaylight` blends away from. */
  private readonly base: { sky: Color; ground: Color; fog: Color; key: Color; keyAt: Vector3 };
  private readonly color = new Color();
  private tanHalfFov = TAN_HALF_FOV;
  private zoom = 1;
  private readonly scratch = new Vector3();

  constructor(container: HTMLElement) {
    this.canvas = document.createElement("canvas");
    this.canvas.setAttribute("aria-hidden", "true");
    container.appendChild(this.canvas);

    try {
      this.renderer = new WebGLRenderer({
        canvas: this.canvas,
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch (error) {
      this.canvas.remove();
      throw error;
    }
    setUp(this.renderer);
    this.environment = roomEnvironment(this.renderer);
    this.scene.environment = this.environment;
    this.scene.fog = this.fog;
    // `Tour.frame` updates the matrices once before `render`; left on, each of
    // the two renderers would walk the whole scene again (3,000 nodes, most of
    // them the map), every frame.
    this.scene.matrixWorldAutoUpdate = false;
    this.top = createTop();

    this.camera.position.set(0, 0, 10);
    this.scene.add(this.camera, this.haze);

    const palette = scenePalette();
    this.fog.color.set(palette.bgRaise);
    const hemisphere = new HemisphereLight(0xcfeaff, palette.bg, BASE_SKY);
    this.scene.add(hemisphere);
    const key = new DirectionalLight(0xffffff, BASE_KEY);
    key.position.set(4, 6, 8);
    this.hemisphere = hemisphere;
    this.key = key;
    this.base = {
      sky: hemisphere.color.clone(),
      ground: hemisphere.groundColor.clone(),
      fog: this.fog.color.clone(),
      key: key.color.clone(),
      keyAt: key.position.clone(),
    };
    const rim = new DirectionalLight(palette.accent, 1.2 + 1.2 * palette.glow);
    rim.position.set(-6, 3, -4);
    this.scene.add(key, rim);
    // The lights light both canvases.
    for (const light of [hemisphere, key, rim]) light.layers.enable(TOP_LAYER);

    this.resize();
  }

  resize() {
    this.width = Math.max(1, window.innerWidth);
    // The canvases are 100lvh tall (see viewport.ts), so the mobile toolbars
    // slide over them instead of resizing them.
    this.height = Math.max(1, viewportHeight());
    const pixelRatio = Math.min(window.devicePixelRatio || 1, this.width > 1920 ? 1.25 : 1.75);
    const phone = this.width < 760 || window.matchMedia("(pointer: coarse)").matches;
    // Both canvases cover the whole screen and redraw every frame. Use fewer
    // pixels on phones: fewest for the road, a little more for the robot and
    // car in front (1.5 still looks sharp on a small screen, and is about a
    // quarter fewer pixels than 1.75).
    this.renderer.setDrawingBufferSize(this.width, this.height, phone ? Math.min(pixelRatio, 1.25) : pixelRatio);
    this.top?.renderer.setDrawingBufferSize(this.width, this.height, phone ? Math.min(pixelRatio, 1.5) : pixelRatio);
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
  }

  get aspect() {
    return this.width / this.height;
  }

  /**
   * Zooms the lens: 1 is the normal view, 2 shows half as much. The fog
   * recedes with it so a zoomed-in subject far away stays clear.
   */
  setZoom(zoom: number) {
    if (Math.abs(zoom - this.zoom) < 1e-4) return;
    this.zoom = zoom;
    this.tanHalfFov = TAN_HALF_FOV / zoom;
    this.camera.fov = (2 * Math.atan(this.tanHalfFov) * 180) / Math.PI;
    this.camera.updateProjectionMatrix();
    this.applyFog();
  }

  /** The fog's range before the lens's zoom (`setDaylight` moves it back for the map). */
  private fogRange = { near: FOG_NEAR, far: FOG_FAR };

  /** The fog recedes with the zoom, so a zoomed-in subject far away stays clear. */
  private applyFog() {
    const reach = this.zoom ** 0.7;
    this.fog.near = this.fogRange.near * reach;
    this.fog.far = this.fogRange.far * reach;
  }

  /**
   * Blends the lights from the page's own (0) to a time of day on the
   * experience map (1). The reflections on the robot and the car dim with it.
   */
  setDaylight(light: Daylight, amount: number) {
    const k = Math.min(1, Math.max(0, amount));
    const { base, color } = this;
    this.hemisphere.color.copy(base.sky).lerp(color.setHex(light.sky), k);
    this.hemisphere.groundColor.copy(base.ground).lerp(color.setHex(light.ground), k);
    this.hemisphere.intensity = BASE_SKY + (light.skyIntensity - BASE_SKY) * k;
    this.key.color.copy(base.key).lerp(color.setHex(light.sunColor), k);
    this.key.intensity = BASE_KEY + (light.sunIntensity - BASE_KEY) * k;
    this.key.position.set(...light.sun).lerp(base.keyAt, 1 - k);
    this.fog.color.copy(base.fog).lerp(color.setHex(light.fog), k);
    // The map is seen from further off than the page's scenes: only its far end hazes over.
    this.fogRange.near = FOG_NEAR + (DRIVE_FOG_NEAR - FOG_NEAR) * k;
    this.fogRange.far = FOG_FAR + (DRIVE_FOG_FAR - FOG_FAR) * k;
    this.applyFog();
    this.scene.environmentIntensity = 1 + (light.environment - 1) * k;
    const haze = this.haze.material as ShaderMaterial;
    haze.uniforms.color!.value.copy(this.fog.color);
    haze.uniforms.opacity!.value = k;
    this.haze.visible = k > 0.001;
    this.camera.getWorldPosition(this.haze.position);
  }

  /**
   * Matches the page's background (light or dark mode): the fog and the
   * horizon haze take `fog`, and the sky light's ground colour `ground`.
   * `setDaylight`, which runs every frame, blends from these.
   */
  setBackdrop({ fog, ground }: { fog: string; ground: string }) {
    this.base.fog.set(fog);
    this.base.ground.set(ground);
  }

  /** Half the visible height, in world units, at `distance` in front of the camera. */
  halfHeightAt(distance: number) {
    return distance * this.tanHalfFov;
  }

  /** World units per CSS pixel at `distance` in front of the camera. */
  unitsPerPixel(distance: number) {
    return (2 * this.halfHeightAt(distance)) / this.height;
  }

  /** Viewport pixel → camera-space point `distance` in front of the camera. */
  screenToCamera(x: number, y: number, distance: number, out: Vector3) {
    const halfH = this.halfHeightAt(distance);
    return out.set(
      ((x / this.width) * 2 - 1) * halfH * this.aspect,
      (1 - (y / this.height) * 2) * halfH,
      -distance,
    );
  }

  /** Camera-space point → viewport pixel. */
  cameraToScreen(point: Vector3, out: ScreenPoint): ScreenPoint {
    const depth = -point.z;
    out.visible = depth > 0.05;
    if (!out.visible) return out;
    const halfH = depth * this.tanHalfFov;
    out.x = (point.x / (halfH * this.aspect) + 1) * 0.5 * this.width;
    out.y = (1 - point.y / halfH) * 0.5 * this.height;
    return out;
  }

  /** World point → viewport pixel. Expects an up-to-date camera matrix. */
  worldToScreen(point: Vector3, out: ScreenPoint): ScreenPoint {
    return this.cameraToScreen(this.camera.worldToLocal(this.scratch.copy(point)), out);
  }

  /** Whether there is a top canvas to put the robot on. */
  get hasTop() {
    return this.top !== null;
  }

  /**
   * Moves the top canvas into `parent` (e.g. an open modal dialog, which the
   * browser draws above everything else on the page), or back to the body.
   */
  mountTop(parent: Element | null) {
    const canvas = this.top?.canvas;
    const into = parent ?? document.body;
    if (canvas && canvas.parentElement !== into) into.appendChild(canvas);
  }

  /** Compiles `root`'s shaders for the main canvas as its materials are now (e.g. another variant of them). */
  async compileMain(root: Object3D) {
    await this.renderer.compileAsync(root, this.camera, this.scene);
  }

  /** Compile and upload the hidden scenes' materials on their own renderers. */
  async prepare(main: Object3D[], foreground: Object3D[]) {
    const prepare = async (renderer: WebGLRenderer, root: Object3D) => {
      await renderer.compileAsync(root, this.camera, this.scene);
      const textures = new Set<Texture>();
      root.traverse((node) => {
        if (!(node instanceof Mesh)) return;
        const materials = Array.isArray(node.material) ? node.material : [node.material];
        for (const material of materials) {
          for (const value of Object.values(material)) {
            if (value instanceof Texture) textures.add(value);
          }
        }
      });
      for (const texture of textures) renderer.initTexture(texture);
    };

    const top = this.top;
    if (!top) {
      await prepare(this.renderer, this.scene);
      return;
    }

    const work = [...main, this.haze].map((root) => prepare(this.renderer, root));
    this.camera.layers.set(TOP_LAYER);
    this.scene.environment = top.environment;
    work.push(...foreground.map((root) => prepare(top.renderer, root)));
    this.scene.environment = this.environment;
    this.camera.layers.set(0);
    await Promise.all(work);
  }

  /**
   * Draws `roots` once, everything in them shown and nothing culled, into a
   * single pixel of the main canvas or the top one: their buffers are
   * uploaded and their materials bound now, while the page loads, rather
   * than on the first frame that shows them (the map's first frame took
   * 50 to 80 ms on a laptop). The next frame clears the pixel. With `only`,
   * just the meshes in that part of `roots` are drawn, to spread the work out.
   */
  warm(roots: Object3D[], canvas: "main" | "top", only?: Object3D) {
    const top = canvas === "top" ? this.top : null;
    if (canvas === "top" && !top) return;
    const renderer = top ? top.renderer : this.renderer;
    const saved: { node: Object3D; visible: boolean; culled: boolean }[] = [];
    for (const root of roots) {
      root.traverse((node) => {
        saved.push({ node, visible: node.visible, culled: node.frustumCulled });
        // Hidden meshes hide what hangs from them too: `only`'s own parents are shown below.
        node.visible = !only || !(node instanceof Mesh);
        node.frustumCulled = false;
      });
    }
    only?.traverse((node) => (node.visible = true));
    only?.traverseAncestors((node) => (node.visible = true));
    this.scene.updateMatrixWorld();
    this.camera.layers.set(top ? TOP_LAYER : 0);
    if (top) this.scene.environment = top.environment;
    renderer.setScissor(0, 0, 1, 1);
    renderer.setScissorTest(true);
    renderer.render(this.scene, this.camera);
    renderer.setScissorTest(false);
    this.scene.environment = this.environment;
    this.camera.layers.set(0);
    for (const { node, visible, culled } of saved) {
      node.visible = visible;
      node.frustumCulled = culled;
    }
  }

  /**
   * Parts with nothing on `TOP_LAYER` (the map): hidden for the top canvas's
   * pass, which would otherwise walk all of them every frame to draw none.
   */
  private readonly mainOnly: Object3D[] = [];

  drawOnMainOnly(...parts: Object3D[]) {
    this.mainOnly.push(...parts);
  }

  /** Whether the main canvas is out of the page, with nothing to draw (`render`). */
  private mainIdle = false;

  /**
   * Draws the frame. `main`: whether anything stands on the main canvas (the
   * map, the tech stack). Without it (the hero, the projects, the contact
   * section) that full-screen canvas is hidden and not drawn: clearing and
   * compositing it cost a phone as much as the robot.
   */
  render(main = true) {
    const camera = this.camera;
    const top = this.top;
    const idle = top !== null && !main;
    if (idle !== this.mainIdle) {
      this.mainIdle = idle;
      this.canvas.style.visibility = idle ? "hidden" : "";
    }
    if (!idle) {
      camera.layers.set(0);
      this.renderer.render(this.scene, camera);
    }
    if (!top) return;
    camera.layers.set(TOP_LAYER);
    this.scene.environment = top.environment;
    const hidden = this.mainOnly.filter((part) => part.visible);
    for (const part of hidden) part.visible = false;
    top.renderer.render(this.scene, camera);
    for (const part of hidden) part.visible = true;
    this.scene.environment = this.environment;
    camera.layers.set(0);
  }

  dispose() {
    this.haze.geometry.dispose();
    (this.haze.material as ShaderMaterial).dispose();
    this.environment.dispose();
    this.renderer.dispose();
    this.canvas.remove();
    if (this.top) {
      this.top.environment.dispose();
      this.top.renderer.dispose();
      this.top.canvas.remove();
    }
  }
}

function setUp(renderer: WebGLRenderer) {
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
}

/** The soft studio lighting reflected in the models (each WebGL context needs its own). */
function roomEnvironment(renderer: WebGLRenderer) {
  const pmrem = new PMREMGenerator(renderer);
  const texture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  return texture;
}

/** The transparent canvas over the whole page, or null if the browser won't give a second WebGL context. */
function createTop() {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, {
    position: "fixed",
    inset: "0",
    width: "100%",
    height: "100%",
    pointerEvents: "none",
    zIndex: "var(--z-robot)",
  });
  // Browsers without lvh ignore this and keep 100%.
  canvas.style.height = "100lvh";
  document.body.appendChild(canvas);
  try {
    const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    setUp(renderer);
    return { canvas, renderer, environment: roomEnvironment(renderer) };
  } catch {
    canvas.remove();
    return null;
  }
}
