import {
  AdditiveBlending,
  BackSide,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  CylinderGeometry,
  FrontSide,
  Group,
  LineBasicMaterial,
  LineLoop,
  Mesh,
  MeshBasicMaterial,
  NormalBlending,
  SRGBColorSpace,
  Vector3,
  type Texture,
} from "three";
import { drumStep, type DrumDesign } from "./deckLayouts";
import { disposeTree } from "./dispose";
import { drawIconGrid, softDisc, type StackItem } from "./holoDraw";
import { rgba, scenePalette } from "./palette";

export interface DrumGroup {
  title: string;
  items: StackItem[];
}

/** Drum size in deck units: radius and band height. */
export const DRUM_RADIUS = 2.6;
export const DRUM_HEIGHT = 2.2;
/** The drum leans back so the viewer looks down onto it a little. */
const DRUM_TILT = 0.15;
const TEX_W = 1024;

/**
 * The tech stack as one band of glass round a drum, a column per group, that
 * turns rigidly with the scroll so the next group comes round from the right.
 * The far side shows faintly through, back to front. Designs:
 * - drum: a smooth glass band with glowing rims;
 * - prism: the same with a flat face per group and bright edges;
 * - halo: no glass, just the icons floating round a ring of light;
 * - arc: only the far wall, seen from inside (the robot stands in the drum).
 */
export class HoloDrum {
  readonly group = new Group();

  private readonly spin = new Group();
  private readonly canvases: HTMLCanvasElement[] = [];
  private readonly textures: CanvasTexture[] = [];
  /** The same images mirrored, for the far wall of the arc, seen from inside. */
  private readonly flipped: Texture[] = [];
  private fronts: Mesh<CylinderGeometry, MeshBasicMaterial>[] = [];
  private backs: Mesh<CylinderGeometry, MeshBasicMaterial>[] = [];
  private readonly parts = new Group();
  private readonly floor: Mesh<CircleGeometry, MeshBasicMaterial>;
  private readonly accent: string;
  private readonly glow: number;
  private design: DrumDesign | null = null;

  constructor(
    private groups: DrumGroup[],
    private readonly fonts: { sans: string; mono: string },
  ) {
    const { accent, glow } = scenePalette();
    this.accent = accent;
    this.glow = glow;
    this.group.rotation.x = DRUM_TILT;
    this.group.add(this.spin);
    this.spin.add(this.parts);

    const texH = Math.round((TEX_W * DRUM_HEIGHT) / (DRUM_RADIUS * drumStep(groups.length)));
    groups.forEach(() => {
      const canvas = document.createElement("canvas");
      canvas.width = TEX_W;
      canvas.height = texH;
      const texture = new CanvasTexture(canvas);
      texture.colorSpace = SRGBColorSpace;
      texture.anisotropy = 8;
      const mirror = texture.clone();
      mirror.repeat.x = -1;
      mirror.offset.x = 1;
      this.canvases.push(canvas);
      this.textures.push(texture);
      this.flipped.push(mirror);
    });

    // A soft pool of light on the floor under the drum.
    this.floor = new Mesh(
      new CircleGeometry(DRUM_RADIUS * 1.35, 64),
      new MeshBasicMaterial({
        map: softDisc(accent),
        transparent: true,
        opacity: 0.35 + 0.3 * glow,
        depthWrite: false,
        blending: AdditiveBlending,
        toneMapped: false,
      }),
    );
    this.floor.rotation.x = -Math.PI / 2;
    this.floor.position.y = -DRUM_HEIGHT / 2 - 0.12;
    this.group.add(this.floor);
  }

  /** Builds the band for a design (only when it changes). */
  setDesign(design: DrumDesign) {
    if (design === this.design) return;
    this.design = design;
    disposeTree(this.parts);
    this.parts.clear();
    this.fronts = [];
    this.backs = [];

    const count = this.groups.length;
    const step = drumStep(count);
    const inside = design === "arc";
    const segments = design === "prism" ? 1 : 24;
    const faint = design === "halo" ? 0.14 : 0.2;

    for (let i = 0; i < count; i++) {
      // Inside, the groups run the other way round, so they read left to right on the far wall.
      const centre = (inside ? -i : i) * step;
      const geometry = new CylinderGeometry(
        DRUM_RADIUS,
        DRUM_RADIUS,
        DRUM_HEIGHT,
        segments,
        1,
        true,
        centre - step / 2,
        step,
      );
      // The near wall writes depth, so the far halves of the rims don't cross its icons.
      const material = (side: typeof FrontSide | typeof BackSide, map: Texture, opacity: number) =>
        new MeshBasicMaterial({
          map,
          side,
          transparent: true,
          opacity,
          depthWrite: side === FrontSide && design !== "halo",
          toneMapped: false,
        });
      // The near side is fully lit all the way round to its edges; only the
      // far side is dimmed. The arc's wall fades smoothly towards its ends.
      const front = new Mesh(geometry, material(FrontSide, this.textures[i]!, 1));
      const back = new Mesh(geometry, material(BackSide, inside ? this.flipped[i]! : this.textures[i]!, inside ? 1 : faint));
      if (inside) fadeEdgeOn(back.material);
      // The far wall first, then the near one over it.
      back.renderOrder = 1;
      front.renderOrder = 2;
      front.visible = !inside;
      this.fronts.push(front);
      this.backs.push(back);
      this.parts.add(back, front);
    }

    // Rims round the top and bottom edges (none for the floating ring, the floor ring only for the arc).
    const rimPoints = (y: number) => {
      const points: Vector3[] = [];
      const corners = design === "prism" ? count : 96;
      for (let k = 0; k < corners; k++) {
        const angle = design === "prism" ? (k - 0.5) * step : (k / corners) * Math.PI * 2;
        points.push(new Vector3(DRUM_RADIUS * Math.sin(angle), y, DRUM_RADIUS * Math.cos(angle)));
      }
      return new BufferGeometry().setFromPoints(points);
    };
    const rimMaterial = (opacity: number) =>
      new LineBasicMaterial({
        color: this.accent,
        transparent: true,
        opacity,
        depthWrite: false,
        blending: this.glow > 0.5 ? AdditiveBlending : NormalBlending,
        toneMapped: false,
      });
    if (design === "drum" || design === "prism") {
      for (const y of [DRUM_HEIGHT / 2, -DRUM_HEIGHT / 2]) {
        const rim = new LineLoop(rimPoints(y), rimMaterial(0.75));
        rim.renderOrder = 3;
        this.parts.add(rim);
      }
    }
    if (design === "halo" || design === "arc") {
      const ring = new LineLoop(rimPoints(-DRUM_HEIGHT / 2 - 0.08), rimMaterial(design === "halo" ? 0.85 : 0.6));
      ring.renderOrder = 3;
      this.parts.add(ring);
    }
    // Prism: a bright edge line where the faces meet.
    if (design === "prism") {
      for (let k = 0; k < count; k++) {
        const angle = (k - 0.5) * step;
        const x = DRUM_RADIUS * Math.sin(angle);
        const z = DRUM_RADIUS * Math.cos(angle);
        const edge = new LineLoop(
          new BufferGeometry().setFromPoints([new Vector3(x, -DRUM_HEIGHT / 2, z), new Vector3(x, DRUM_HEIGHT / 2, z)]),
          rimMaterial(0.55),
        );
        edge.renderOrder = 3;
        this.parts.add(edge);
      }
    }
    this.floor.material.opacity = (design === "halo" ? 0.55 : 0.35) + 0.3 * this.glow;
    this.redraw();
  }

  /** New labels (e.g. another language). The number of groups must stay the same. */
  setGroups(groups: DrumGroup[]) {
    if (groups.length !== this.groups.length) throw new Error("HoloDrum: the number of groups cannot change");
    this.groups = groups;
    this.redraw();
  }

  /** Repaints the band, e.g. once web fonts have loaded. */
  redraw() {
    const bare = this.design === "halo";
    const prism = this.design === "prism";
    this.groups.forEach((group, i) => {
      drawSegment(this.canvases[i]!, group, i, this.fonts, { bare, edges: prism });
      this.textures[i]!.needsUpdate = true;
      this.flipped[i]!.needsUpdate = true;
    });
  }

  /** Turns the drum so `position` (0 … count - 1, continuous) faces the viewer. */
  update(position: number) {
    const count = this.groups.length;
    const step = drumStep(count);
    const inside = this.design === "arc";
    // Rigid turn: every group keeps its place on the band.
    this.spin.rotation.y = inside ? Math.PI + position * step : -position * step;
  }

  dispose() {
    disposeTree(this.group);
    this.flipped.forEach((texture) => texture.dispose());
  }
}

/**
 * Fades a surface out smoothly as it turns edge-on to the viewer (per pixel,
 * so neighbouring groups blend with no seam between them).
 */
function fadeEdgeOn(material: MeshBasicMaterial) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying float vFacing;")
      .replace(
        "#include <project_vertex>",
        "#include <project_vertex>\nvFacing = abs(dot(normalize(normalMatrix * normal), normalize(-mvPosition.xyz)));",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vFacing;")
      .replace("#include <map_fragment>", "#include <map_fragment>\ndiffuseColor.a *= smoothstep(0.08, 0.6, vFacing);");
  };
}

/** One group's share of the band: glass (unless bare), a header and the icon grid. */
function drawSegment(
  canvas: HTMLCanvasElement,
  group: DrumGroup,
  index: number,
  fonts: { sans: string; mono: string },
  { bare, edges }: { bare: boolean; edges: boolean },
) {
  const { accent, glow } = scenePalette();
  const c = canvas.getContext("2d")!;
  const w = canvas.width;
  const h = canvas.height;
  c.clearRect(0, 0, w, h);

  if (!bare) {
    // Glass: darker at the bottom, a bright line along the top and bottom
    // edges, faint scanlines. No side edges on the smooth drum, so the
    // segments join into one band.
    const body = c.createLinearGradient(0, 0, 0, h);
    body.addColorStop(0, "rgba(10, 52, 104, 0.62)");
    body.addColorStop(0.5, "rgba(4, 30, 68, 0.5)");
    body.addColorStop(1, "rgba(2, 16, 42, 0.62)");
    c.fillStyle = body;
    c.fillRect(0, 0, w, h);
    const sheen = c.createLinearGradient(0, 0, 0, h * 0.35);
    sheen.addColorStop(0, rgba(accent, 0.16));
    sheen.addColorStop(1, rgba(accent, 0));
    c.fillStyle = sheen;
    c.fillRect(0, 0, w, h * 0.35);
    c.fillStyle = rgba(accent, 0.04);
    for (let y = 8; y < h; y += 6) c.fillRect(0, y, w, 1);
    c.fillStyle = rgba(accent, 0.55 + 0.3 * glow);
    c.fillRect(0, 0, w, 4);
    c.fillRect(0, h - 4, w, 4);
    if (edges) {
      c.fillStyle = rgba(accent, 0.35);
      c.fillRect(0, 0, 3, h);
      c.fillRect(w - 3, 0, 3, h);
    }
  }

  // Header: number and title, centred.
  c.textBaseline = "middle";
  let size = 46;
  do {
    c.font = `700 ${size}px ${fonts.sans}`;
    size -= 2;
  } while (c.measureText(group.title).width > w - 220 && size > 24);
  const titleW = c.measureText(group.title).width;
  const number = String(index + 1).padStart(2, "0");
  c.font = `500 30px ${fonts.mono}`;
  const numberW = c.measureText(number).width + 16;
  const x = (w - titleW - numberW) / 2;
  c.textAlign = "left";
  c.fillStyle = accent;
  c.fillText(number, x, 74);
  c.font = `700 ${size + 2}px ${fonts.sans}`;
  c.fillStyle = "#ffffff";
  if (bare) {
    c.shadowColor = "rgba(0, 6, 20, 0.9)";
    c.shadowBlur = 10;
  }
  c.fillText(group.title, x + numberW, 76);
  c.shadowBlur = 0;

  drawIconGrid(c, group.items, { left: 60, top: 128, width: w - 120, height: h - 160 }, fonts.sans, glow, {
    maxIcon: 104,
    labelSize: 28,
    labelShadow: bare,
  });
}
