import {
  AdditiveBlending,
  BackSide,
  CanvasTexture,
  CircleGeometry,
  CylinderGeometry,
  FrontSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  NormalBlending,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
} from "three";
import { getIcon } from "@/lib/icons";
import { disposeTree } from "./dispose";
import { rgba, scenePalette } from "./palette";

export interface RingGroup {
  title: string;
  items: { name: string; icon: string }[];
}

export interface SceneFonts {
  sans: string;
  mono: string;
}

const RADIUS = 2.4;
const HEIGHT = 1.32;
const TILT = 0.24;
const PANEL_GAP = 0.06;
const TEX_W = 1024;
const TEX_H = 570;

/**
 * A glass cylinder of tech-stack panels, one per group. `setAngle(index * step)`
 * brings panel `index` to the front; the panels move right to left as the
 * angle grows, like slides.
 */
export class Ring {
  static readonly radius = RADIUS;
  static readonly height = HEIGHT;

  readonly group = new Group();
  readonly count: number;
  readonly step: number;

  private readonly spinner = new Group();
  private readonly canvases: HTMLCanvasElement[] = [];
  private readonly textures: CanvasTexture[] = [];
  private readonly materials: MeshBasicMaterial[] = [];

  constructor(
    private groups: RingGroup[],
    private readonly fonts: SceneFonts,
  ) {
    this.count = groups.length;
    this.step = (Math.PI * 2) / this.count;
    this.group.rotation.x = TILT;
    this.group.add(this.spinner);

    groups.forEach((_, index) => {
      const canvas = document.createElement("canvas");
      canvas.width = TEX_W;
      canvas.height = TEX_H;
      const texture = new CanvasTexture(canvas);
      texture.colorSpace = SRGBColorSpace;
      texture.anisotropy = 8;
      this.canvases.push(canvas);
      this.textures.push(texture);

      const width = this.step - PANEL_GAP;
      const geometry = new CylinderGeometry(
        RADIUS,
        RADIUS,
        HEIGHT,
        36,
        1,
        true,
        index * this.step - width / 2,
        width,
      );
      // Inside faces of the far panels, seen faintly through the glass.
      const backMaterial = this.material(texture, BackSide, 0.2);
      const back = new Mesh(geometry, backMaterial);
      back.renderOrder = 1;
      const front = new Mesh(geometry, this.material(texture, FrontSide, 1));
      front.renderOrder = 2;
      this.spinner.add(back, front);
    });
    this.redraw();

    // Rims and a dot at every panel seam, so the spin reads clearly. They glow
    // in neon palettes and are plain lines otherwise.
    const { accent, accentDim, glow } = scenePalette();
    const rimMaterial = new MeshBasicMaterial({
      color: glow > 0.5 ? accent : accentDim,
      toneMapped: false,
      transparent: true,
      opacity: 0.6 + 0.4 * glow,
    });
    rimMaterial.userData.baseOpacity = rimMaterial.opacity;
    this.materials.push(rimMaterial);
    for (const y of [HEIGHT / 2 + 0.05, -HEIGHT / 2 - 0.05]) {
      const rim = new Mesh(new TorusGeometry(RADIUS, 0.016, 8, 160), rimMaterial);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = y;
      this.group.add(rim);
    }
    const dotGeometry = new SphereGeometry(0.045, 12, 8);
    for (let i = 0; i < this.count; i++) {
      const angle = i * this.step + this.step / 2;
      const dot = new Mesh(dotGeometry, rimMaterial);
      dot.position.set(Math.sin(angle) * RADIUS, HEIGHT / 2 + 0.05, Math.cos(angle) * RADIUS);
      this.spinner.add(dot);
    }

    const floor = new Mesh(
      new CircleGeometry(RADIUS * 1.3, 64),
      this.material(glowTexture(), FrontSide, 0.2 + 0.35 * glow, true),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -HEIGHT / 2 - 0.3;
    this.group.add(floor);
  }

  /** New labels (e.g. another language). The number of groups must stay the same. */
  setGroups(groups: RingGroup[]) {
    if (groups.length !== this.count) throw new Error("Ring: the number of groups cannot change");
    this.groups = groups;
    this.redraw();
  }

  /** Repaints the panels, e.g. once web fonts have loaded. */
  redraw() {
    this.groups.forEach((group, index) => {
      drawPanel(this.canvases[index]!, group, index, this.fonts);
      this.textures[index]!.needsUpdate = true;
    });
  }

  setAngle(angle: number) {
    this.spinner.rotation.y = -angle;
  }

  setOpacity(opacity: number) {
    for (const material of this.materials) {
      material.opacity = (material.userData.baseOpacity as number) * opacity;
    }
  }

  /**
   * Point on top of the front rim in the ring's parent space (camera space),
   * where the robot stands. Expects `group.matrix` to be current.
   */
  topFront(out: Vector3, lift: number) {
    return this.localPoint(0, HEIGHT / 2 + lift, RADIUS, out);
  }

  /**
   * A point in the ring's own space (y up its axis, z towards the viewer,
   * before tilt and scale) moved into its parent space (camera space).
   * Expects `group.matrix` to be current.
   */
  localPoint(x: number, y: number, z: number, out: Vector3) {
    return out.set(x, y, z).applyMatrix4(this.group.matrix);
  }

  dispose() {
    disposeTree(this.group);
  }

  private material(
    map: CanvasTexture,
    side: typeof FrontSide | typeof BackSide,
    opacity: number,
    additive = false,
  ) {
    const material = new MeshBasicMaterial({
      map,
      side,
      transparent: true,
      opacity,
      depthWrite: false,
      toneMapped: false,
      blending: additive ? AdditiveBlending : NormalBlending,
    });
    material.userData.baseOpacity = opacity;
    this.materials.push(material);
    return material;
  }
}

function drawPanel(canvas: HTMLCanvasElement, group: RingGroup, index: number, fonts: SceneFonts) {
  const { accent, glow } = scenePalette();
  const c = canvas.getContext("2d")!;
  c.clearRect(0, 0, TEX_W, TEX_H);

  // Glass body.
  c.beginPath();
  c.roundRect(8, 8, TEX_W - 16, TEX_H - 16, 36);
  const body = c.createLinearGradient(0, 0, 0, TEX_H);
  body.addColorStop(0, "rgba(0, 46, 100, 0.74)");
  body.addColorStop(1, "rgba(0, 14, 42, 0.66)");
  c.fillStyle = body;
  c.fill();
  c.lineWidth = 3;
  c.strokeStyle = rgba(accent, 0.35 + 0.2 * glow);
  c.stroke();
  c.fillStyle = accent;
  c.fillRect(56, 8, 130, 6);

  // Header: number and group title (shrunk to fit long translations).
  c.textBaseline = "middle";
  c.textAlign = "left";
  c.font = `500 30px ${fonts.mono}`;
  c.fillStyle = accent;
  c.fillText(String(index + 1).padStart(2, "0"), 56, 76);
  let size = 46;
  do {
    c.font = `700 ${size}px ${fonts.sans}`;
    size -= 2;
  } while (c.measureText(group.title).width > TEX_W - 190 && size > 24);
  c.fillStyle = "#ffffff";
  c.fillText(group.title, 116, 78);

  // Icon grid, last row centred.
  const items = group.items;
  const cols = items.length <= 4 ? items.length : 3;
  const rows = Math.ceil(items.length / cols);
  const left = 48;
  const top = 132;
  const cellW = (TEX_W - left * 2) / cols;
  const cellH = (TEX_H - top - 36) / rows;
  const iconSize = Math.min(100, cellH * 0.48);

  items.forEach((item, i) => {
    const row = Math.floor(i / cols);
    const inRow = Math.min(cols, items.length - row * cols);
    const col = i % cols;
    const cx = left + (cols - inRow) * (cellW / 2) + col * cellW + cellW / 2;
    const iconTop = top + row * cellH + (cellH - (iconSize + 46)) / 2;
    const icon = getIcon(item.icon);

    c.save();
    c.translate(cx - iconSize / 2, iconTop);
    c.scale(iconSize / 24, iconSize / 24);
    c.shadowColor = icon.color;
    c.shadowBlur = 22 * glow;
    c.fillStyle = icon.color;
    c.fill(new Path2D(icon.path));
    c.restore();

    c.font = `500 27px ${fonts.sans}`;
    c.textAlign = "center";
    c.fillStyle = "#d4e4ff";
    c.fillText(item.name, cx, iconTop + iconSize + 30);
  });
}

function glowTexture() {
  const { accent } = scenePalette();
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const c = canvas.getContext("2d")!;
  const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, rgba(accent, 0.5));
  g.addColorStop(0.55, rgba(accent, 0.12));
  g.addColorStop(1, rgba(accent, 0));
  c.fillStyle = g;
  c.fillRect(0, 0, 256, 256);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
