import { CanvasTexture, SRGBColorSpace } from "three";
import { rgba, scenePalette } from "./palette";

export type ScreenMode = "off" | "boot" | "face";
/** "photo": Visal's photo on a cyan display. "simple": glowing robot eyes and a mouth. */
export type FaceStyle = "photo" | "simple";

const W = 512;
const H = 384;
const BOOT_SECONDS = 1.3;
const LINE_SECONDS = 0.1;

const BOOT_LINES = [
  "VISAL.OS v1.0",
  "> rebooting core ........ ok",
  "> calibrating thrusters . ok",
  "> loading personality ... ok",
  "> mounting face ..........",
];

/** The screen's lit colour: the palette accent. */
const lit = () => scenePalette().accent;

/**
 * The robot's face display, drawn on a 2D canvas and used as a texture.
 * "boot" plays a quick CRT power-on and terminal boot log, then switches to "face".
 */
export class FaceScreen {
  readonly texture: CanvasTexture;
  mode: ScreenMode = "off";
  /** Called once when the boot log finishes and the face appears. */
  onBooted: (() => void) | null = null;
  /** The simple face smiles with closed eyes while this is set (e.g. waving). */
  happy = false;
  /**
   * How far the face has turned into a torch lens, 0..1: while the robot
   * shines its beam, the screen becomes a glowing reflector instead of a face.
   */
  beam = 0;

  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly scanlines: HTMLCanvasElement;
  private readonly style: FaceStyle;
  private face: HTMLImageElement | null = null;
  private modeTime = 0;
  private glitch = 0;
  private nextGlitch = 6;
  private sinceDraw = 1;
  private blink = 0;
  private nextBlink = 1.5;
  private look = 0;
  private nextLook = 2.5;

  /**
   * @param faceUrl The profile photo; used by the photo style.
   * @param monoFont CSS font-family for the boot log.
   * @param flipY False for meshes with glTF-style UVs (origin at the top left).
   */
  constructor(
    faceUrl: string,
    private readonly monoFont: string,
    { flipY = true, style = "photo" }: { flipY?: boolean; style?: FaceStyle } = {},
  ) {
    this.style = style;
    this.canvas = document.createElement("canvas");
    this.canvas.width = W;
    this.canvas.height = H;
    this.ctx = this.canvas.getContext("2d")!;
    this.texture = new CanvasTexture(this.canvas);
    this.texture.colorSpace = SRGBColorSpace;
    this.texture.flipY = flipY;
    this.texture.anisotropy = 4;

    this.scanlines = document.createElement("canvas");
    this.scanlines.width = W;
    this.scanlines.height = H;
    const s = this.scanlines.getContext("2d")!;
    s.fillStyle = "rgba(0, 0, 0, 0.16)";
    for (let y = 0; y < H; y += 3) s.fillRect(0, y, W, 1);

    if (style === "photo") {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => (this.face = img);
      img.src = faceUrl;
    }

    this.draw(0);
  }

  setMode(mode: ScreenMode) {
    if (mode === this.mode) return;
    this.mode = mode;
    this.modeTime = 0;
    if (mode === "face") this.glitch = 1;
    this.sinceDraw = 1;
  }

  /** Short glitch burst, e.g. when the robot lands or does a trick. */
  kick(amount = 0.6) {
    this.glitch = Math.max(this.glitch, amount);
  }

  update(dt: number, time: number) {
    this.modeTime += dt;
    this.glitch = Math.max(0, this.glitch - dt * 2.2);

    if (this.mode === "boot" && this.modeTime >= BOOT_SECONDS) {
      this.setMode("face");
      this.onBooted?.();
    }
    if (this.mode === "face") {
      this.nextGlitch -= dt;
      if (this.nextGlitch <= 0) {
        this.glitch = 0.45;
        this.nextGlitch = 5 + Math.random() * 7;
      }
      // Blink now and then, and glance left or right.
      this.nextBlink -= dt;
      if (this.nextBlink <= 0) {
        this.blink = 0.14;
        this.nextBlink = 2.2 + Math.random() * 3;
      }
      this.blink = Math.max(0, this.blink - dt);
      this.nextLook -= dt;
      if (this.nextLook <= 0) {
        this.look = [-1, 0, 0, 1][Math.floor(Math.random() * 4)]!;
        this.nextLook = 1.4 + Math.random() * 2.6;
      }
    }

    // ~30 fps is plenty for a screen effect.
    this.sinceDraw += dt;
    if (this.sinceDraw < 1 / 30) return;
    this.sinceDraw = 0;
    this.draw(time);
    this.texture.needsUpdate = true;
  }

  private draw(time: number) {
    const c = this.ctx;
    c.save();
    c.clearRect(0, 0, W, H);
    c.beginPath();
    c.roundRect(0, 0, W, H, 46);
    c.clip();

    if (this.mode === "off") this.drawOff();
    else if (this.mode === "boot") this.drawBoot();
    else if (this.style === "simple") this.drawSimple(time);
    else this.drawFace(time);
    if (this.mode === "face" && this.beam > 0.01) this.drawLens(time, Math.min(1, this.beam));

    if (this.glitch > 0.02) this.drawGlitch();

    // Glass reflection over everything.
    const g = c.createLinearGradient(0, 0, W * 0.6, H);
    g.addColorStop(0, "rgba(255,255,255,0.10)");
    g.addColorStop(0.35, "rgba(255,255,255,0.02)");
    g.addColorStop(0.36, "rgba(255,255,255,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    c.restore();
  }

  /**
   * The face as a torch: a dark bezel, a faceted reflector of rings and a
   * white-hot core with a halo, pulsing a little. Drawn over the face at
   * `amount`, so it fades in and out (and flickers with the beam).
   */
  private drawLens(time: number, amount: number) {
    const c = this.ctx;
    const accent = lit();
    const cx = W / 2;
    const cy = H / 2;
    const r = H * 0.47;
    const pulse = 1 + 0.035 * Math.sin(time * 9);
    c.save();
    c.globalAlpha = amount;

    c.fillStyle = "#020a18";
    c.fillRect(0, 0, W, H);

    // The reflector: bright towards the middle, its rings and facets catching the light.
    const bowl = c.createRadialGradient(cx, cy, 0, cx, cy, r);
    bowl.addColorStop(0, rgba(accent, 0.9));
    bowl.addColorStop(0.45, rgba(accent, 0.35));
    bowl.addColorStop(1, rgba(accent, 0.06));
    c.fillStyle = bowl;
    c.beginPath();
    c.arc(cx, cy, r, 0, Math.PI * 2);
    c.fill();

    c.strokeStyle = rgba(accent, 0.35);
    c.lineWidth = 1.5;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      c.beginPath();
      c.moveTo(cx + Math.cos(a) * r * 0.3, cy + Math.sin(a) * r * 0.3);
      c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      c.stroke();
    }
    for (let i = 0; i < 5; i++) {
      c.strokeStyle = `rgba(255, 255, 255, ${(0.32 - i * 0.05).toFixed(2)})`;
      c.lineWidth = 3 - i * 0.4;
      c.beginPath();
      c.arc(cx, cy, r * (0.36 + i * 0.16), 0, Math.PI * 2);
      c.stroke();
    }

    // The bulb: white-hot, with a halo spilling over the rings.
    const core = c.createRadialGradient(cx, cy, 0, cx, cy, r * 0.62 * pulse);
    core.addColorStop(0, "rgba(255, 255, 255, 1)");
    core.addColorStop(0.28, "rgba(240, 250, 255, 0.95)");
    core.addColorStop(0.55, rgba(accent, 0.55));
    core.addColorStop(1, rgba(accent, 0));
    c.fillStyle = core;
    c.fillRect(0, 0, W, H);

    // Rim of the lens.
    c.strokeStyle = "rgba(255, 255, 255, 0.55)";
    c.lineWidth = 6;
    c.beginPath();
    c.arc(cx, cy, r, 0, Math.PI * 2);
    c.stroke();
    c.restore();
  }

  private drawOff() {
    const c = this.ctx;
    c.fillStyle = "#020814";
    c.fillRect(0, 0, W, H);
  }

  private drawBoot() {
    const c = this.ctx;
    const t = this.modeTime;
    c.fillStyle = "#020814";
    c.fillRect(0, 0, W, H);

    // CRT power-on: a line grows across, then opens up into a flash.
    if (t < 0.25) {
      const grow = Math.min(1, t / 0.12);
      const open = Math.max(0, (t - 0.12) / 0.13);
      const h = 3 + open * H;
      c.fillStyle = `rgba(190, 240, 255, ${1 - open * 0.85})`;
      c.fillRect(W / 2 - (W / 2) * grow, H / 2 - h / 2, W * grow, h);
      return;
    }

    c.font = `500 25px ${this.monoFont}`;
    c.textBaseline = "top";
    const shown = Math.floor((t - 0.25) / LINE_SECONDS) + 1;
    BOOT_LINES.slice(0, shown).forEach((line, i) => {
      c.fillStyle = i === 0 ? lit() : "#9fdcff";
      c.fillText(line, 34, 40 + i * 40);
    });

    // Progress bar.
    const p = Math.max(0, Math.min(1, (t - 0.7) / 0.5));
    c.strokeStyle = rgba(lit(), 0.6);
    c.lineWidth = 2;
    c.strokeRect(34, 270, W - 68, 22);
    c.fillStyle = lit();
    c.fillRect(38, 274, (W - 76) * p, 14);

    // Blinking cursor.
    if (Math.floor(t * 6) % 2 === 0) c.fillRect(34, 312, 14, 26);
    c.drawImage(this.scanlines, 0, 0);
  }

  /** Two glowing eyes and a mouth on a dark display. */
  private drawSimple(time: number) {
    const c = this.ctx;
    const bg = c.createRadialGradient(W / 2, H * 0.47, 20, W / 2, H / 2, W * 0.65);
    bg.addColorStop(0, "#0d2d5c");
    bg.addColorStop(1, "#020b1e");
    c.fillStyle = bg;
    c.fillRect(0, 0, W, H);
    c.fillStyle = rgba(lit(), 0.09);
    for (let y = 8; y < H; y += 16) for (let x = 8; x < W; x += 16) c.fillRect(x - 1, y - 1, 2, 2);

    // Reveal: a scan line wipes the face in from the top.
    const reveal = Math.min(1, this.modeTime / 0.35);
    const wipeY = reveal * (H + 20);
    c.save();
    c.beginPath();
    c.rect(0, 0, W, wipeY);
    c.clip();
    c.shadowColor = lit();
    c.shadowBlur = 8 + 18 * scenePalette().glow;
    c.fillStyle = lit();
    c.strokeStyle = lit();
    c.lineCap = "round";
    const lookX = this.look * 14;
    for (const cx of [176, 336]) {
      const x = cx + lookX;
      const y = 172;
      if (this.happy) {
        c.lineWidth = 16;
        c.beginPath();
        c.arc(x, y + 22, 40, 1.15 * Math.PI, 1.85 * Math.PI);
        c.stroke();
      } else if (this.blink > 0) {
        c.beginPath();
        c.roundRect(x - 42, y - 6, 84, 12, 6);
        c.fill();
      } else {
        c.beginPath();
        c.roundRect(x - 34, y - 50, 68, 100, 34);
        c.fill();
      }
    }
    c.lineWidth = 12;
    if (this.happy) {
      c.beginPath();
      c.moveTo(204, 266);
      c.quadraticCurveTo(256, 326, 308, 266);
      c.closePath();
      c.fill();
    } else {
      c.beginPath();
      c.moveTo(214, 276);
      c.quadraticCurveTo(256, 304, 298, 276);
      c.stroke();
    }
    c.restore();
    if (reveal < 1) {
      c.fillStyle = "rgba(160, 235, 255, 0.85)";
      c.fillRect(0, wipeY - 3, W, 3);
    }

    c.drawImage(this.scanlines, 0, 0);
    this.drawBand(time);
    this.drawVignette();
  }

  private drawFace(time: number) {
    const c = this.ctx;
    const t = this.modeTime;

    const bg = c.createRadialGradient(W / 2, H * 0.42, 20, W / 2, H / 2, W * 0.62);
    bg.addColorStop(0, "#0d4a7a");
    bg.addColorStop(1, "#021230");
    c.fillStyle = bg;
    c.fillRect(0, 0, W, H);

    c.strokeStyle = rgba(lit(), 0.07);
    c.lineWidth = 1;
    for (let x = 16; x < W; x += 32) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, H);
      c.stroke();
    }
    for (let y = 16; y < H; y += 32) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(W, y);
      c.stroke();
    }

    // Reveal: a scan line wipes the face in from the top.
    const reveal = Math.min(1, t / 0.4);
    const wipeY = reveal * (H + 20);
    if (this.face) {
      c.save();
      c.beginPath();
      c.rect(0, 0, W, wipeY);
      c.clip();
      const s = 452;
      c.drawImage(this.face, (W - s) / 2, -22, s, s);
      // Fade the shirt collar out at the bottom.
      const fade = c.createLinearGradient(0, H * 0.78, 0, H);
      fade.addColorStop(0, "rgba(2, 18, 48, 0)");
      fade.addColorStop(1, "rgba(2, 18, 48, 0.95)");
      c.fillStyle = fade;
      c.fillRect(0, H * 0.7, W, H * 0.3);
      c.restore();
    }
    if (reveal < 1) {
      c.fillStyle = "rgba(160, 235, 255, 0.85)";
      c.fillRect(0, wipeY - 3, W, 3);
    }

    // Display texture: cyan tint, scanlines, a slow bright band, vignette.
    c.fillStyle = rgba(lit(), 0.07);
    c.fillRect(0, 0, W, H);
    c.drawImage(this.scanlines, 0, 0);
    this.drawBand(time);
    this.drawVignette();
  }

  private drawBand(time: number) {
    const c = this.ctx;
    const bandY = ((time * 70) % (H + 120)) - 60;
    const band = c.createLinearGradient(0, bandY - 40, 0, bandY + 40);
    band.addColorStop(0, "rgba(160, 235, 255, 0)");
    band.addColorStop(0.5, "rgba(160, 235, 255, 0.07)");
    band.addColorStop(1, "rgba(160, 235, 255, 0)");
    c.fillStyle = band;
    c.fillRect(0, bandY - 40, W, 80);
  }

  private drawVignette() {
    const c = this.ctx;
    const vig = c.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.66);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(0,0,0,0.5)");
    c.fillStyle = vig;
    c.fillRect(0, 0, W, H);
  }

  private drawGlitch() {
    const c = this.ctx;
    const slices = 3 + Math.floor(this.glitch * 6);
    for (let i = 0; i < slices; i++) {
      const y = Math.random() * H;
      const h = 4 + Math.random() * 26;
      const dx = (Math.random() - 0.5) * 70 * this.glitch;
      c.drawImage(this.canvas, 0, y, W, h, dx, y, W, h);
    }
    c.fillStyle = rgba(lit(), 0.08 * this.glitch);
    c.fillRect(0, 0, W, H);
  }
}
