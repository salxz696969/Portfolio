import {
  AdditiveBlending,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  NormalBlending,
  PlaneGeometry,
  RingGeometry,
  SRGBColorSpace,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { getIcon } from "@/lib/icons";
import {
  CIRCLE_RADIUS,
  newPlacement,
  PANEL_H,
  PANEL_W,
  placePanel,
  type DeckDesign,
} from "./deckLayouts";
import { disposeTree } from "./dispose";
import { clamp } from "./math";
import { rgba, scenePalette } from "./palette";

export interface DeckGroup {
  title: string;
  items: { name: string; icon: string }[];
}

export interface SceneFonts {
  sans: string;
  mono: string;
}

const TEX_W = 1024;
const TEX_H = 570;
/**
 * Where the robot hovers. Wide screens: out to the right, past the panels
 * waiting on that side, so it stands well clear of the screens. Narrow
 * screens: below the front panel's bottom-right corner.
 */
const ROBOT_WIDE = new Vector3(PANEL_W / 2 + 2.45, -0.1, 0.35);
const ROBOT_COMPACT = new Vector3(PANEL_W * 0.32, -PANEL_H / 2 - 0.85, 0.7);
/** The control pad floats at the robot's hands (offset from the robot), tilted up towards it. */
const PAD_OFFSET = new Vector3(-0.45, -0.5, 0.4);
const PAD_W = 0.78;
const PAD_H = 0.48;
/** Share of the placeholder's width the front panel takes. */
const PANEL_SHARE = { wide: 0.62, compact: 0.96 };
/**
 * The "circle" design: the robot in the middle of the ring of screens, the
 * front screen (the back of the ring) just above its head, the whole ring
 * tipped towards the viewer so it reads as a circle, and the touch screen
 * floating in front of the robot at waist height.
 */
const CIRCLE = {
  robot: new Vector3(0, -1.15, 0),
  robotScale: 0.85,
  panelsY: 0.2,
  tilt: 0.2,
  pad: new Vector3(-0.05, -1.62, 0.6),
  padTilt: -0.75,
  padScale: 1.25,
  /** Where the robot's finger lands on the touch screen (pad space). */
  touch: new Vector3(-0.1, 0.13, 0.002),
};
/** The side designs: robot size (relative to the deck) and its turn towards the panels on its left. */
const PRESENTER = { scale: 0.55, yaw: -0.6 };

/**
 * The tech stack as floating hologram panels, one per group, that slide right
 * to left as you scroll (`DeckDesign` picks how they are laid out). The robot
 * works them from a small hologram control pad, which beams to the front panel.
 */
export class HoloDeck {
  readonly group = new Group();
  readonly count: number;

  private readonly panelGroup = new Group();
  private readonly panels: Mesh<PlaneGeometry, MeshBasicMaterial>[] = [];
  private readonly canvases: HTMLCanvasElement[] = [];
  private readonly textures: CanvasTexture[] = [];
  private readonly padCanvas = document.createElement("canvas");
  private readonly padTexture: CanvasTexture;
  private readonly pad: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private readonly ripple: Mesh<RingGeometry, MeshBasicMaterial>;
  private readonly beam: Mesh<BufferGeometry, MeshBasicMaterial>;
  private readonly placement = newPlacement();
  private readonly glow: number;
  private readonly robotAt = new Vector3();
  private compact: boolean | null = null;
  private padActive = -1;

  constructor(
    private groups: DeckGroup[],
    private readonly fonts: SceneFonts,
    private design: DeckDesign,
  ) {
    const { accent, glow } = scenePalette();
    this.glow = glow;
    this.count = groups.length;
    this.group.add(this.panelGroup);

    const geometry = new PlaneGeometry(PANEL_W, PANEL_H);
    groups.forEach(() => {
      const canvas = document.createElement("canvas");
      canvas.width = TEX_W;
      canvas.height = TEX_H;
      const texture = new CanvasTexture(canvas);
      texture.colorSpace = SRGBColorSpace;
      texture.anisotropy = 8;
      this.canvases.push(canvas);
      this.textures.push(texture);
      const panel = new Mesh(
        geometry,
        new MeshBasicMaterial({
          map: texture,
          transparent: true,
          depthWrite: false,
          side: DoubleSide,
          toneMapped: false,
        }),
      );
      this.panels.push(panel);
      this.panelGroup.add(panel);
    });

    // Projector bar under the front panel, with a soft pool of light below it.
    const emitter = new Mesh(
      new RoundedBoxGeometry(PANEL_W * 0.72, 0.06, 0.14, 2, 0.03),
      new MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.55 + 0.35 * glow, toneMapped: false }),
    );
    emitter.position.set(0, -PANEL_H / 2 - 0.22, 0);
    const pool = new Mesh(
      new CircleGeometry(PANEL_W * 0.55, 48),
      new MeshBasicMaterial({
        map: softDisc(accent),
        transparent: true,
        opacity: 0.25 + 0.35 * glow,
        depthWrite: false,
        blending: AdditiveBlending,
        toneMapped: false,
      }),
    );
    pool.rotation.x = -Math.PI / 2;
    pool.scale.set(1, 0.35, 1);
    pool.position.set(0, -PANEL_H / 2 - 0.28, 0);
    this.panelGroup.add(emitter, pool);

    // The robot's control pad: a small hologram tablet with a dot per panel.
    this.padCanvas.width = 512;
    this.padCanvas.height = 316;
    this.padTexture = new CanvasTexture(this.padCanvas);
    this.padTexture.colorSpace = SRGBColorSpace;
    this.pad = new Mesh(
      new PlaneGeometry(PAD_W, PAD_H),
      new MeshBasicMaterial({
        map: this.padTexture,
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        toneMapped: false,
      }),
    );
    this.pad.rotation.order = "YXZ";
    this.group.add(this.pad);

    // A ring that spreads from the fingertip on each tap.
    this.ripple = new Mesh(
      new RingGeometry(0.05, 0.075, 40),
      new MeshBasicMaterial({
        color: accent,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: DoubleSide,
        blending: glow > 0.5 ? AdditiveBlending : NormalBlending,
        toneMapped: false,
      }),
    );
    this.ripple.position.copy(CIRCLE.touch);
    this.pad.add(this.ripple);

    // A faint beam from the pad to the front panel's right edge (placed in setCompact).
    const beamGeometry = new BufferGeometry();
    beamGeometry.setAttribute("position", new Float32BufferAttribute(new Array(12).fill(0), 3));
    beamGeometry.setAttribute(
      "color",
      new Float32BufferAttribute(
        [1, 1, 1, 0.55, 1, 1, 1, 0.55, 1, 1, 1, 0.05, 1, 1, 1, 0.05],
        4,
      ),
    );
    beamGeometry.setIndex([0, 1, 2, 0, 2, 3]);
    this.beam = new Mesh(
      beamGeometry,
      new MeshBasicMaterial({
        color: accent,
        vertexColors: true,
        transparent: true,
        opacity: 0.3,
        depthWrite: false,
        side: DoubleSide,
        blending: glow > 0.5 ? AdditiveBlending : NormalBlending,
        toneMapped: false,
      }),
    );
    this.group.add(this.beam);

    this.setCompact(false);
    this.redraw();
    this.update(0, 0, 0);
  }

  /** Size of the panels plus the robot, in deck units, for fitting the deck to its placeholder. */
  fitSize(): { width: number; height: number } {
    if (this.design === "circle") return this.compact ? { width: 4.4, height: 3.6 } : { width: 5.4, height: 3.2 };
    return this.compact
      ? { width: PANEL_W / PANEL_SHARE.compact, height: PANEL_H + 2.1 }
      : { width: PANEL_W / PANEL_SHARE.wide, height: PANEL_H + 0.9 };
  }

  /** Narrow screens put the robot below the panels instead of beside them. */
  setCompact(compact: boolean) {
    if (compact === this.compact) return;
    this.compact = compact;
    this.layout();
  }

  setDesign(design: DeckDesign) {
    if (design === this.design) return;
    this.design = design;
    this.layout();
  }

  /** Places the robot, its touch screen and the beam for the current design and screen shape. */
  private layout() {
    const compact = Boolean(this.compact);
    if (this.design === "circle") {
      this.group.rotation.x = CIRCLE.tilt;
      this.panelGroup.position.set(0, CIRCLE.panelsY, -CIRCLE_RADIUS);
      this.robotAt.copy(CIRCLE.robot);
      this.pad.position.copy(CIRCLE.pad);
      this.pad.rotation.set(CIRCLE.padTilt, 0, 0);
      this.pad.scale.setScalar(CIRCLE.padScale);
      // The robot taps its screen; no beam needed.
      this.beam.visible = false;
      return;
    }
    this.group.rotation.x = 0;
    this.panelGroup.position.set(0, 0, 0);
    this.robotAt.copy(compact ? ROBOT_COMPACT : ROBOT_WIDE);
    const pad = this.pad.position.copy(this.robotAt).add(PAD_OFFSET);
    this.pad.rotation.set(-0.85, -0.35, 0);
    this.pad.scale.setScalar(1);
    this.beam.visible = true;
    const edgeX = PANEL_W / 2;
    const edgeY = compact ? -PANEL_H / 2 : 0;
    const position = this.beam.geometry.getAttribute("position") as Float32BufferAttribute;
    position.setXYZ(0, pad.x - 0.3, pad.y + 0.08, pad.z);
    position.setXYZ(1, pad.x + 0.1, pad.y + 0.12, pad.z - 0.12);
    position.setXYZ(2, edgeX, edgeY + PANEL_H * 0.38, 0);
    position.setXYZ(3, compact ? edgeX - 0.8 : edgeX, edgeY - (compact ? 0 : PANEL_H * 0.38), 0);
    position.needsUpdate = true;
    this.beam.geometry.computeBoundingSphere();
  }

  /** New labels (e.g. another language). The number of groups must stay the same. */
  setGroups(groups: DeckGroup[]) {
    if (groups.length !== this.count) throw new Error("HoloDeck: the number of groups cannot change");
    this.groups = groups;
    this.redraw();
  }

  /** Repaints the panels, e.g. once web fonts have loaded. */
  redraw() {
    this.groups.forEach((group, index) => {
      drawPanel(this.canvases[index]!, group, index, this.fonts);
      this.textures[index]!.needsUpdate = true;
    });
    this.padActive = -1;
  }

  /**
   * Lays the panels out for `position` (0 … count - 1, continuous). `speed`
   * is how fast they are sliding, in panels per second: the beam brightens
   * while the robot is swiping. `tapPhase` (0..1, 1 = no tap) is how far the
   * robot's tap on the touch screen has got: the screen flashes and dips
   * under the finger, and a ring spreads from it as the finger lifts.
   */
  update(position: number, speed: number, time: number, tapPhase = 1) {
    const press = Math.sin(Math.PI * clamp(tapPhase));
    this.pad.material.opacity = 0.8 + 0.2 * press;
    this.pad.scale.setScalar((this.design === "circle" ? CIRCLE.padScale : 1) * (1 - 0.05 * press));
    const spread = clamp((tapPhase - 0.45) / 0.55);
    this.ripple.visible = this.design === "circle" && tapPhase > 0.45 && tapPhase < 1;
    this.ripple.scale.setScalar(1 + 3.5 * spread);
    this.ripple.material.opacity = 0.9 * (1 - spread);
    const p = this.placement;
    this.panels.forEach((panel, i) => {
      placePanel(this.design, i - position, this.count, p);
      panel.position.set(p.x, p.y, p.z);
      panel.rotation.y = p.yaw;
      panel.scale.setScalar(p.scale);
      panel.material.opacity = p.opacity;
      panel.visible = p.opacity > 0.01;
    });

    const swipe = clamp(Math.abs(speed) * 1.5);
    this.beam.material.opacity =
      (0.16 + 0.12 * this.glow + 0.3 * swipe) * (0.85 + 0.15 * Math.sin(time * 5));

    const active = Math.round(clamp(position, 0, this.count - 1));
    if (active !== this.padActive) {
      this.padActive = active;
      drawPad(this.padCanvas, active, this.count, this.fonts);
      this.padTexture.needsUpdate = true;
    }
  }

  /** Where the robot hovers, in the deck's parent space (camera space). Expects `group.matrix` to be current. */
  robotSpot(out: Vector3) {
    return out.copy(this.robotAt).applyMatrix4(this.group.matrix);
  }

  /**
   * How the robot stands: its size relative to the deck, its turn, and whether
   * it works the touch screen (the circle, facing the viewer) or presents the
   * panels from the side.
   */
  robotStance(): { scale: number; yaw: number; console: boolean } {
    return this.design === "circle"
      ? { scale: CIRCLE.robotScale, yaw: 0, console: true }
      : { scale: PRESENTER.scale, yaw: PRESENTER.yaw, console: false };
  }

  dispose() {
    disposeTree(this.group);
  }
}

/** A hologram panel: translucent glass, scanlines, corner brackets, title and icon grid. */
function drawPanel(canvas: HTMLCanvasElement, group: DeckGroup, index: number, fonts: SceneFonts) {
  const { accent, glow } = scenePalette();
  const c = canvas.getContext("2d")!;
  c.clearRect(0, 0, TEX_W, TEX_H);

  c.beginPath();
  c.roundRect(8, 8, TEX_W - 16, TEX_H - 16, 28);
  const body = c.createLinearGradient(0, 0, 0, TEX_H);
  body.addColorStop(0, "rgba(6, 40, 86, 0.84)");
  body.addColorStop(1, "rgba(2, 16, 42, 0.78)");
  c.fillStyle = body;
  c.fill();
  c.lineWidth = 2;
  c.strokeStyle = rgba(accent, 0.3 + 0.2 * glow);
  c.stroke();

  // Scanlines, faint, so it reads as a projection.
  c.save();
  c.clip();
  c.fillStyle = rgba(accent, 0.05);
  for (let y = 12; y < TEX_H; y += 6) c.fillRect(0, y, TEX_W, 1);
  c.restore();

  // Corner brackets.
  c.strokeStyle = accent;
  c.lineWidth = 5;
  c.lineCap = "round";
  const arm = 46;
  for (const [x, y, dx, dy] of [
    [22, 22, 1, 1],
    [TEX_W - 22, 22, -1, 1],
    [22, TEX_H - 22, 1, -1],
    [TEX_W - 22, TEX_H - 22, -1, -1],
  ] as const) {
    c.beginPath();
    c.moveTo(x + dx * arm, y);
    c.lineTo(x, y);
    c.lineTo(x, y + dy * arm);
    c.stroke();
  }

  // Header: number and group title (shrunk to fit long translations).
  c.textBaseline = "middle";
  c.textAlign = "left";
  c.font = `500 30px ${fonts.mono}`;
  c.fillStyle = accent;
  c.fillText(String(index + 1).padStart(2, "0"), 64, 82);
  let size = 46;
  do {
    c.font = `700 ${size}px ${fonts.sans}`;
    size -= 2;
  } while (c.measureText(group.title).width > TEX_W - 200 && size > 24);
  c.fillStyle = "#ffffff";
  c.fillText(group.title, 124, 84);

  // Icon grid, last row centred.
  const items = group.items;
  const cols = items.length <= 4 ? items.length : 3;
  const rows = Math.ceil(items.length / cols);
  const left = 56;
  const top = 140;
  const cellW = (TEX_W - left * 2) / cols;
  const cellH = (TEX_H - top - 44) / rows;
  const iconSize = Math.min(96, cellH * 0.46);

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
    c.shadowBlur = 18 * glow;
    c.fillStyle = icon.color;
    c.fill(new Path2D(icon.path));
    c.restore();

    c.font = `500 27px ${fonts.sans}`;
    c.textAlign = "center";
    c.fillStyle = "#d4e4ff";
    c.fillText(item.name, cx, iconTop + iconSize + 30);
  });
}

/** The control pad: a dot per panel (the front one lit) and "03 / 06". */
function drawPad(canvas: HTMLCanvasElement, active: number, count: number, fonts: SceneFonts) {
  const { accent } = scenePalette();
  const c = canvas.getContext("2d")!;
  const w = canvas.width;
  const h = canvas.height;
  c.clearRect(0, 0, w, h);
  c.beginPath();
  c.roundRect(6, 6, w - 12, h - 12, 26);
  c.fillStyle = "rgba(4, 30, 66, 0.6)";
  c.fill();
  c.lineWidth = 3;
  c.strokeStyle = rgba(accent, 0.7);
  c.stroke();

  const gap = (w - 120) / Math.max(count - 1, 1);
  for (let i = 0; i < count; i++) {
    const x = 60 + i * gap;
    c.beginPath();
    c.arc(x, h * 0.42, i === active ? 18 : 10, 0, Math.PI * 2);
    c.fillStyle = i === active ? accent : rgba(accent, 0.35);
    c.fill();
  }
  c.font = `500 44px ${fonts.mono}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillStyle = "#d4e4ff";
  c.fillText(`${String(active + 1).padStart(2, "0")} / ${String(count).padStart(2, "0")}`, w / 2, h * 0.75);
}

function softDisc(accent: string) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const c = canvas.getContext("2d")!;
  const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, rgba(accent, 0.6));
  g.addColorStop(0.5, rgba(accent, 0.15));
  g.addColorStop(1, rgba(accent, 0));
  c.fillStyle = g;
  c.fillRect(0, 0, 256, 256);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
