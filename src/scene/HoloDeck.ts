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
  type Object3D,
  PlaneGeometry,
  SRGBColorSpace,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  CIRCLE_RADIUS,
  isDrumDesign,
  newPlacement,
  PANEL_H,
  PANEL_W,
  placePanel,
  type DeckDesign,
} from "./deckLayouts";
import { disposeTree } from "./dispose";
import { drawIconGrid, fillHologram, rainbowStroke, softDisc } from "./holoDraw";
import { DRUM_HEIGHT, DRUM_RADIUS, HoloDrum } from "./HoloDrum";
import { clamp } from "./math";
import { loopOffset } from "./projectRail";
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
};
/** The side designs: robot size (relative to the deck) and its turn towards the panels on its left. */
const PRESENTER = { scale: 0.55, yaw: -0.6 };
/**
 * Drum designs: the robot stands at its touch screen to the right of the
 * drum, turned a little towards it (in front of it on narrow screens), or in
 * the middle of the arc. The drum moves left so the two together are centred.
 */
const DRUM_STANCE = {
  scale: 1.1,
  side: new Vector3(DRUM_RADIUS + 1.0, -0.6, 0.7),
  sideYaw: -0.35,
  /** Narrow screens: the drum up top and the robot below it, a little to the right. */
  compact: new Vector3(0.7, -1.45, DRUM_RADIUS * 0.85),
  compactLift: 1.25,
  inside: new Vector3(0, -1.35, 0.3),
  /** In the arc the wall rises so the robot's head stays below the current group's icons. */
  insideLift: 0.8,
  insideScale: 0.92,
  shift: -0.6,
};
/** The touch screen's place relative to the robot (turned with it). */
const PAD_FROM_ROBOT = new Vector3(-0.05, -0.47, 0.6);
const UP = new Vector3(0, 1, 0);

/** A touch screen the robot carries (see `HoloDeck.makeTablet`). */
export interface HandTablet {
  readonly group: Group;
  /** Puts a gallery's screenshots on the screen, `at` (continuous, wrapping) in the middle. */
  show(shots: readonly Slide[], at: number, rise?: number): void;
  /** `touch` (0..1) brightens the glass while the finger is on it; `shown` fades the tablet in. */
  update(touch: number, shown: number): void;
  dispose(): void;
}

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
  private readonly beam: Mesh<BufferGeometry, MeshBasicMaterial>;
  private readonly placement = newPlacement();
  private readonly glow: number;
  private readonly robotAt = new Vector3();
  private robotYaw = 0;
  /** The touch screen's size before the tap dips it. */
  private padBase = 1;
  /** Which panel the touch screen's mini slider was last drawn at (NaN: draw it again). */
  private padAt = Number.NaN;
  private readonly drum: HoloDrum;
  private compact: boolean | null = null;

  constructor(
    private groups: DeckGroup[],
    private readonly fonts: SceneFonts,
    private design: DeckDesign,
  ) {
    const { accent, glow } = scenePalette();
    this.glow = glow;
    this.count = groups.length;
    this.group.add(this.panelGroup);
    this.drum = new HoloDrum(groups, fonts);
    this.group.add(this.drum.group);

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
          forceSinglePass: true,
          toneMapped: false,
        }),
      );
      this.panels.push(panel);
      this.panelGroup.add(panel);
    });

    // Projector bar under the front panel, with a soft pool of light below it.
    const emitter = new Mesh(
      new RoundedBoxGeometry(PANEL_W * 0.72, 0.06, 0.14, 2, 0.03),
      new MeshBasicMaterial({
        color: accent,
        transparent: true,
        opacity: 0.55 + 0.35 * glow,
        toneMapped: false,
      }),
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
        forceSinglePass: true,
        toneMapped: false,
      }),
    );
    this.pad.rotation.order = "YXZ";
    this.group.add(this.pad);

    // A faint beam from the pad to the front panel's right edge (placed in setCompact).
    const beamGeometry = new BufferGeometry();
    beamGeometry.setAttribute("position", new Float32BufferAttribute(new Array(12).fill(0), 3));
    beamGeometry.setAttribute(
      "color",
      new Float32BufferAttribute([1, 1, 1, 0.55, 1, 1, 1, 0.55, 1, 1, 1, 0.05, 1, 1, 1, 0.05], 4),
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
        forceSinglePass: true,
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
    if (isDrumDesign(this.design)) {
      if (this.compact) return { width: DRUM_RADIUS * 2 + 0.4, height: DRUM_HEIGHT + 3.0 };
      return this.design === "arc"
        ? { width: DRUM_RADIUS * 2 + 0.4, height: DRUM_HEIGHT + 1.6 }
        : { width: DRUM_RADIUS * 2 + 2.0, height: DRUM_HEIGHT + 0.9 };
    }
    if (this.design === "circle")
      return this.compact ? { width: 4.4, height: 3.6 } : { width: 5.4, height: 3.2 };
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
    this.padAt = Number.NaN;
    this.layout();
  }

  /** Places the robot, its touch screen and the beam for the current design and screen shape. */
  private layout() {
    const compact = Boolean(this.compact);
    const drum = isDrumDesign(this.design);
    this.drum.group.visible = drum;
    this.panelGroup.visible = !drum;
    if (isDrumDesign(this.design)) {
      this.drum.setDesign(this.design);
      this.group.rotation.x = 0;
      const inside = this.design === "arc";
      const beside = !inside && !compact;
      this.drum.group.position.set(
        beside ? DRUM_STANCE.shift : 0,
        inside ? DRUM_STANCE.insideLift : compact ? DRUM_STANCE.compactLift : 0,
        0,
      );
      this.robotAt.copy(
        inside ? DRUM_STANCE.inside : compact ? DRUM_STANCE.compact : DRUM_STANCE.side,
      );
      if (beside) this.robotAt.x += DRUM_STANCE.shift;
      this.robotYaw = beside ? DRUM_STANCE.sideYaw : 0;
      // The pad keeps its place at the robot's hands as the robot grows.
      const grow = (inside ? DRUM_STANCE.insideScale : DRUM_STANCE.scale) / CIRCLE.robotScale;
      this.pad.position
        .copy(PAD_FROM_ROBOT)
        .multiplyScalar(grow)
        .applyAxisAngle(UP, this.robotYaw)
        .add(this.robotAt);
      this.pad.rotation.set(CIRCLE.padTilt, this.robotYaw, 0);
      this.padBase = CIRCLE.padScale * grow;
      this.beam.visible = false;
      // The robot holds a tablet instead (`makeTablet`, shown by the tour).
      this.pad.visible = false;
      return;
    }
    if (this.design === "circle") {
      this.robotYaw = 0;
      this.group.rotation.x = CIRCLE.tilt;
      this.panelGroup.position.set(0, CIRCLE.panelsY, -CIRCLE_RADIUS);
      this.robotAt.copy(CIRCLE.robot);
      this.pad.position.copy(CIRCLE.pad);
      this.pad.rotation.set(CIRCLE.padTilt, 0, 0);
      this.padBase = CIRCLE.padScale;
      // The robot holds a tablet instead (`makeTablet`); no beam needed.
      this.beam.visible = false;
      this.pad.visible = false;
      return;
    }
    this.group.rotation.x = 0;
    this.panelGroup.position.set(0, 0, 0);
    this.robotYaw = PRESENTER.yaw;
    this.robotAt.copy(compact ? ROBOT_COMPACT : ROBOT_WIDE);
    const pad = this.pad.position.copy(this.robotAt).add(PAD_OFFSET);
    this.pad.rotation.set(-0.85, -0.35, 0);
    this.padBase = 1;
    this.pad.visible = true;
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
    if (groups.length !== this.count)
      throw new Error("HoloDeck: the number of groups cannot change");
    this.groups = groups;
    this.drum.setGroups(groups);
    this.redraw();
  }

  /** The drum follows the page's light or dark mode (the panels and tablets stay dark). */
  setTheme(theme: "light" | "dark") {
    this.drum.setTheme(theme);
  }

  /** Takes up a new accent: the drum's rims and light, then every panel and screen. */
  recolour() {
    this.drum.recolour();
    this.redraw();
  }

  /** Repaints the panels, e.g. once web fonts have loaded. */
  redraw() {
    this.drum.redraw();
    this.groups.forEach((group, index) => {
      drawPanel(this.canvases[index]!, group, this.fonts);
      this.textures[index]!.needsUpdate = true;
    });
    // The touch screen shows the panels: draw it again on the next update.
    this.padAt = Number.NaN;
    // A new list, so a tablet showing them draws them again too.
    this.slides = [...this.canvases];
  }

  /** The panels as pictures, for the robot's hand-held tablet (a new list after every redraw). */
  slides: readonly Slide[] = [];

  /**
   * Lays the panels out for `position` (0 … count - 1, continuous). `speed`
   * is how fast they are sliding, in panels per second: the beam brightens
   * while the robot is swiping. `touch` (0..1) is the robot's finger on the
   * touch screen: the glass brightens while it is down.
   */
  update(position: number, speed: number, time: number, touch = 0) {
    // The touch screen's mini slider follows the panels (round the drum, it wraps).
    // Hidden (the drums and the circle, where the robot holds a tablet instead),
    // it isn't drawn at all, and is drawn afresh once it shows again.
    if (!this.pad.visible) this.padAt = Number.NaN;
    else if (!(Math.abs(position - this.padAt) < 0.002)) {
      this.padAt = position;
      drawTablet(this.padCanvas, this.canvases, position, isDrumDesign(this.design));
      this.padTexture.needsUpdate = true;
    }
    this.pad.material.opacity = 0.82 + 0.18 * touch;
    this.pad.scale.setScalar(this.padBase);
    const design = this.design;
    if (isDrumDesign(design)) this.drum.update(position);
    const p = this.placement;
    if (!isDrumDesign(design))
      this.panels.forEach((panel, i) => {
        placePanel(design, i - position, this.count, p);
        panel.position.set(p.x, p.y, p.z);
        panel.rotation.y = p.yaw;
        panel.scale.setScalar(p.scale);
        panel.material.opacity = p.opacity;
        panel.visible = p.opacity > 0.01;
      });

    const swipe = clamp(Math.abs(speed) * 1.5);
    this.beam.material.opacity =
      (0.16 + 0.12 * this.glow + 0.3 * swipe) * (0.85 + 0.15 * Math.sin(time * 5));
  }

  /** Where the robot hovers, in the deck's parent space (camera space). Expects `group.matrix` to be current. */
  robotSpot(out: Vector3) {
    return out.copy(this.robotAt).applyMatrix4(this.group.matrix);
  }

  /**
   * A tablet for the robot to carry: add `group` to the robot's root and it
   * sits where the robot's hands reach in its console pose (as at the circle
   * and the drums), turned up towards its face. `show` puts a gallery on its
   * screen; `update` moves the fingertip's glow (`fingerX` -1 … 1, `touch`
   * 0..1) and fades the tablet in (`shown`).
   */
  makeTablet(): HandTablet {
    // At the circle the robot (scale CIRCLE.robotScale) has the pad at
    // PAD_FROM_ROBOT; in the robot's own units that is divided by its scale.
    const unit = 1 / CIRCLE.robotScale;
    const group = new Group();
    group.position.copy(PAD_FROM_ROBOT).multiplyScalar(unit);
    // The screen faces the robot, which looks down at it; the half turn in its
    // own plane puts the picture's top at the far edge, upright for the robot.
    group.rotation.set(-Math.PI - CIRCLE.padTilt, 0, Math.PI);
    group.scale.setScalar(CIRCLE.padScale * unit);
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 316;
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    // See-through hologram glass: the page sees the picture from behind.
    const glassMaterial = new MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      forceSinglePass: true,
      toneMapped: false,
    });
    const glass = new Mesh(this.pad.geometry, glassMaterial);
    group.add(glass);
    group.visible = false;

    let drawnShots: readonly Slide[] | null = null;
    let drawnAt = 0;
    let drawnRise = 0;
    let drawnReady = -1;
    return {
      group,
      show(shots, at, rise = 0) {
        // Redraw when the gallery or its place changes, or another picture has loaded.
        const ready = shots.filter(isLoaded).length;
        if (
          shots === drawnShots &&
          Math.abs(at - drawnAt) < 0.002 &&
          Math.abs(rise - drawnRise) < 0.002 &&
          ready === drawnReady
        )
          return;
        drawnShots = shots;
        drawnAt = at;
        drawnRise = rise;
        drawnReady = ready;
        // Reversed: seen from the robot's side, so the cards move the way its finger does.
        drawTablet(canvas, shots, at, true, rise, true);
        texture.needsUpdate = true;
      },
      update(touch, shown) {
        group.visible = shown > 0.01;
        glassMaterial.opacity = (0.82 + 0.18 * touch) * shown;
      },
      dispose() {
        texture.dispose();
        glassMaterial.dispose();
      },
    };
  }

  /** The robot's touch screen / control pad, which goes on whichever canvas the robot is on so it stays in front of it. */
  get touchScreen(): Object3D {
    return this.pad;
  }

  /**
   * How the robot stands: its size relative to the deck, its turn, and whether
   * it works the touch screen (the circle and the drums) or presents the
   * panels from the side.
   */
  robotStance(): { scale: number; yaw: number; console: boolean } {
    const drum = isDrumDesign(this.design);
    const console = drum || this.design === "circle";
    const scale = drum
      ? this.design === "arc"
        ? DRUM_STANCE.insideScale
        : DRUM_STANCE.scale
      : console
        ? CIRCLE.robotScale
        : PRESENTER.scale;
    return { scale, yaw: this.robotYaw, console };
  }

  dispose() {
    this.drum.dispose();
    disposeTree(this.group);
  }
}

/** A hologram panel: translucent glass, scanlines, corner brackets, title and icon grid. */
function drawPanel(canvas: HTMLCanvasElement, group: DeckGroup, fonts: SceneFonts) {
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

  // Header: the group's title (shrunk to fit long translations).
  c.textBaseline = "middle";
  c.textAlign = "left";
  let size = 46;
  do {
    c.font = `700 ${size}px ${fonts.sans}`;
    size -= 2;
  } while (c.measureText(group.title).width > TEX_W - 200 && size > 24);
  c.fillStyle = "#ffffff";
  c.fillText(group.title, 64, 84);

  drawIconGrid(
    c,
    group.items,
    { left: 56, top: 140, width: TEX_W - 112, height: TEX_H - 184 },
    fonts.sans,
    glow,
  );
}

/** A touch screen's glass in the ring finish (`drawTablet` draws on it, then `drawPadRim`). */
function drawPad(canvas: HTMLCanvasElement) {
  const { accent } = scenePalette();
  const c = canvas.getContext("2d")!;
  const w = canvas.width;
  const h = canvas.height;
  // The glass only changes with the accent: painted once, then copied.
  const key = `${w}x${h}:${accent}`;
  let glass = padGlass.get(key);
  if (!glass) {
    glass = document.createElement("canvas");
    glass.width = w;
    glass.height = h;
    const g = glass.getContext("2d")!;
    g.beginPath();
    g.roundRect(6, 6, w - 12, h - 12, 26);
    g.clip();
    fillHologram(g, w, h, accent);
    padGlass.set(key, glass);
  }
  c.clearRect(0, 0, w, h);
  c.drawImage(glass, 0, 0);
}

const padGlass = new Map<string, HTMLCanvasElement>();

/** How wide a tablet's cards are drawn at most (`drawTablet`), so the width its thumbnails need. */
const THUMB_W = 320;
/**
 * Small copies of a tablet's slides, per list of slides (a new list is drawn
 * afresh). Shrinking a full-size screenshot or a 1024px panel on every frame
 * the tablet slides is what made the drum and the projects slow on phones.
 */
const thumbnails = new WeakMap<readonly Slide[], (HTMLCanvasElement | undefined)[]>();

function thumbnail(shots: readonly Slide[], i: number): CanvasImageSource {
  const shot = shots[i]!;
  const width = slideWidth(shot);
  const height = slideHeight(shot);
  if (width <= THUMB_W) return shot;
  let list = thumbnails.get(shots);
  if (!list) {
    list = [];
    thumbnails.set(shots, list);
  }
  let thumb = list[i];
  if (!thumb) {
    thumb = document.createElement("canvas");
    thumb.width = THUMB_W;
    thumb.height = Math.max(1, Math.round((THUMB_W * height) / width));
    const t = thumb.getContext("2d")!;
    t.imageSmoothingQuality = "high";
    t.drawImage(shot, 0, 0, thumb.width, thumb.height);
    list[i] = thumb;
  }
  return thumb;
}

/** The screen's rim: the drum's rainbow, left to right. */
function drawPadRim(canvas: HTMLCanvasElement) {
  const c = canvas.getContext("2d")!;
  c.beginPath();
  c.roundRect(6, 6, canvas.width - 12, canvas.height - 12, 26);
  c.lineWidth = 3;
  c.strokeStyle = rainbowStroke(c, canvas.width);
  c.stroke();
}

/**
 * A tablet screen (the projects tablet, and the tech stack's touch screen):
 * the current slide in the middle with its neighbours peeking in at the
 * sides (sliding as `at` changes; `loop` wraps the ends round) and a dot
 * per slide; `rise` slides the lot up or down the screen. The robot swipes
 * across the picture itself. A picture still
 * loading is a placeholder.
 */
function drawTablet(
  canvas: HTMLCanvasElement,
  shots: readonly Slide[],
  at: number,
  loop = true,
  rise = 0,
  reverse = false,
) {
  const side = reverse ? -1 : 1;
  const { accent } = scenePalette();
  const c = canvas.getContext("2d")!;
  const w = canvas.width;
  const h = canvas.height;
  drawPad(canvas);
  c.save();
  c.beginPath();
  c.roundRect(6, 6, w - 12, h - 12, 26);
  c.clip();

  // The slides as cards (shaped like the first one), the middle one full size and lit.
  const first = shots[0];
  const aspect = first && isLoaded(first) ? slideWidth(first) / slideHeight(first) : 1.6;
  const cardW = Math.min(300, 200 * aspect);
  const cardH = cardW / aspect;
  // `rise` slides it all in from below (> 0) or above (< 0), for a new gallery.
  const cy = h / 2 - 14 + rise * h;
  const gap = cardW + 20;
  const n = shots.length;
  const card = (x: number, scale: number) => {
    const cw = cardW * scale;
    const ch = cardH * scale;
    c.beginPath();
    c.roundRect(x - cw / 2, cy - ch / 2, cw, ch, 12 * scale);
    return { left: x - cw / 2, top: cy - ch / 2, cw, ch };
  };
  for (let i = 0; i < n; i++) {
    const d = loop ? loopOffset(i - at, n) : i - at;
    if (Math.abs(d) > 1.6) continue;
    const near = Math.min(1, Math.abs(d));
    const box = card(w / 2 + side * d * gap, 1 - 0.2 * near);
    c.save();
    c.globalAlpha = 1 - 0.6 * near;
    c.clip();
    const shot = shots[i]!;
    if (isLoaded(shot)) {
      c.drawImage(thumbnail(shots, i), box.left, box.top, box.cw, box.ch);
    } else {
      c.fillStyle = rgba(accent, 0.18);
      c.fillRect(box.left, box.top, box.cw, box.ch);
    }
    c.restore();
    c.lineWidth = 2;
    c.strokeStyle = near < 0.5 ? rgba(accent, 0.9) : "rgba(255, 255, 255, 0.25)";
    c.stroke();
  }
  if (n === 0) {
    card(w / 2, 1);
    c.fillStyle = rgba(accent, 0.14);
    c.fill();
  }

  // A dot per screenshot.
  const current = n > 0 ? ((Math.round(at) % n) + n) % n : 0;
  for (let i = 0; i < n; i++) {
    c.beginPath();
    c.arc(
      w / 2 + side * (i - (n - 1) / 2) * 16,
      cy + cardH / 2 + 22,
      i === current ? 4.5 : 3,
      0,
      Math.PI * 2,
    );
    c.fillStyle = i === current ? rgba(accent, 1) : "rgba(255, 255, 255, 0.3)";
    c.fill();
  }
  c.restore();
  drawPadRim(canvas);
}

/** What a tablet shows: screenshots, or panels already drawn on canvases. */
type Slide = HTMLImageElement | HTMLCanvasElement;
const isLoaded = (slide: Slide) =>
  slide instanceof HTMLCanvasElement || (slide.complete && slide.naturalWidth > 0);
const slideWidth = (slide: Slide) =>
  slide instanceof HTMLCanvasElement ? slide.width : slide.naturalWidth;
const slideHeight = (slide: Slide) =>
  slide instanceof HTMLCanvasElement ? slide.height : slide.naturalHeight;
