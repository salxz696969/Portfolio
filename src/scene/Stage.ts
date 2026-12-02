import {
  ACESFilmicToneMapping,
  DirectionalLight,
  Fog,
  HemisphereLight,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
  type Texture,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { scenePalette } from "./palette";

export interface ScreenPoint {
  x: number;
  y: number;
  /** False when the point is behind the camera. */
  visible: boolean;
}

const FOV = 35;
/** tan(half the vertical field of view) at zoom 1. */
export const TAN_HALF_FOV = Math.tan(((FOV / 2) * Math.PI) / 180);
const FOG_NEAR = 32;
const FOG_FAR = 96;

/**
 * Renderer, camera and lights. The canvas covers the viewport, so viewport
 * pixels and camera-space positions convert with plain perspective maths.
 * The robot and the tech-stack ring are children of the camera and are placed
 * in camera space; the road and car live in world space.
 */
export class Stage {
  readonly canvas: HTMLCanvasElement;
  readonly renderer: WebGLRenderer;
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(FOV, 1, 0.1, 220);
  width = 1;
  height = 1;

  private readonly environment: Texture;
  private readonly fog = new Fog(0x00102a, FOG_NEAR, FOG_FAR);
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
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    const pmrem = new PMREMGenerator(this.renderer);
    this.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    this.scene.environment = this.environment;
    this.scene.fog = this.fog;

    this.camera.position.set(0, 0, 10);
    this.scene.add(this.camera);

    const palette = scenePalette();
    this.fog.color.set(palette.bgRaise);
    this.scene.add(new HemisphereLight(0xcfeaff, palette.bg, 1.1));
    const key = new DirectionalLight(0xffffff, 2.2);
    key.position.set(4, 6, 8);
    const rim = new DirectionalLight(palette.accent, 1.2 + 1.2 * palette.glow);
    rim.position.set(-6, 3, -4);
    this.scene.add(key, rim);

    this.resize();
  }

  resize() {
    this.width = Math.max(1, window.innerWidth);
    this.height = Math.max(1, window.innerHeight);
    const maxRatio = this.width > 1920 ? 1.25 : 1.75;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxRatio));
    this.renderer.setSize(this.width, this.height, false);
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
    const reach = zoom ** 0.7;
    this.fog.near = FOG_NEAR * reach;
    this.fog.far = FOG_FAR * reach;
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

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.environment.dispose();
    this.renderer.dispose();
    this.canvas.remove();
  }
}
