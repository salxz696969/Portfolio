import { CanvasTexture, SRGBColorSpace } from "three";
import { rgba, scenePalette } from "./palette";

export type ScreenMode = "off" | "boot" | "face";
/** "photo": Visal's photo on a cyan display. "simple": glowing robot eyes and a mouth. */
export type FaceStyle = "photo" | "simple";

const W = 512;
const H = 384;
const BOOT_SECONDS = 1.3;
const LINE_SECONDS = 0.1;
const CHANNEL_SECONDS = 0.46;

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

  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly scanlines: HTMLCanvasElement;
  private readonly style: FaceStyle;
  private face: HTMLImageElement | null = null;
  private snow: HTMLCanvasElement | null = null;
  private aboutPortrait = false;
  private channelTime = CHANNEL_SECONDS;
  private modeTime = 0;
  private glitch = 0;
  private nextGlitch = 6;
  private sinceDraw = 1;
  private blink = 0;
  private nextBlink = 1.5;
  private look = 0;
  private nextLook = 2.5;

  /**
   * @param faceUrl The profile photo for About Me and the photo style.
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

    const img = new Image();
    img.decoding = "async";
    img.onload = () => (this.face = img);
    img.src = faceUrl;

    this.draw(0);
  }

  setMode(mode: ScreenMode) {
    if (mode === this.mode) return;
    this.mode = mode;
    this.modeTime = 0;
    if (mode === "face") this.glitch = 1;
    this.sinceDraw = 1;
  }

  setAboutPortrait(visible: boolean, animate: boolean) {
    const show = this.style === "simple" && visible && this.face !== null && this.mode === "face";
    if (show === this.aboutPortrait) return;
    this.aboutPortrait = show;
    this.channelTime = show && animate ? 0 : CHANNEL_SECONDS;
    this.sinceDraw = 1;
  }

  /** Short glitch burst, e.g. when the robot lands or does a trick. */
  kick(amount = 0.6) {
    this.glitch = Math.max(this.glitch, amount);
  }

  update(dt: number, time: number) {
    this.modeTime += dt;
    this.channelTime = Math.min(this.channelTime + dt, CHANNEL_SECONDS);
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
    else if (this.style === "photo" || this.aboutPortrait) this.drawFace(time);
    else this.drawSimple(time);

    if (this.glitch > 0.02) this.drawGlitch();
    if (this.aboutPortrait && this.channelTime < CHANNEL_SECONDS) this.drawChannelChange();

    // Glass reflection over everything.
    const g = c.createLinearGradient(0, 0, W * 0.6, H);
    g.addColorStop(0, "rgba(255,255,255,0.10)");
    g.addColorStop(0.35, "rgba(255,255,255,0.02)");
    g.addColorStop(0.36, "rgba(255,255,255,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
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
    const photo = this.face;
    if (photo) {
      c.save();
      c.beginPath();
      c.rect(0, 0, W, wipeY);
      c.clip();
      const padding = 12;
      const scale = Math.min((W - padding * 2) / photo.naturalWidth, (H - padding * 2) / photo.naturalHeight);
      const width = photo.naturalWidth * scale;
      const height = photo.naturalHeight * scale;
      c.drawImage(photo, (W - width) / 2, (H - height) / 2, width, height);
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

  /** The old channel drops out, then the new picture locks in through rolling static. */
  private drawChannelChange() {
    if (!this.snow) {
      const snow = document.createElement("canvas");
      snow.width = 160;
      snow.height = 120;
      const context = snow.getContext("2d")!;
      const noise = context.createImageData(snow.width, snow.height);
      for (let i = 0; i < noise.data.length; i += 4) {
        const gray = Math.random() * 220;
        noise.data[i] = noise.data[i + 1] = noise.data[i + 2] = gray;
        noise.data[i + 3] = 255;
      }
      context.putImageData(noise, 0, 0);
      this.snow = snow;
    }

    const c = this.ctx;
    const progress = this.channelTime / CHANNEL_SECONDS;
    const strength = 1 - progress;
    const bandHeight = 28;
    const bandY = (H - bandHeight) * progress;
    c.save();
    c.drawImage(this.canvas, 0, bandY, W, bandHeight, 34 * strength, bandY, W, bandHeight);
    c.fillStyle = `rgba(4, 9, 16, ${Math.max(0, 1 - progress * 2.4)})`;
    c.fillRect(0, 0, W, H);
    c.imageSmoothingEnabled = false;
    c.globalAlpha = 0.7 * strength ** 2;
    c.drawImage(this.snow, Math.floor(Math.random() * 33), Math.floor(Math.random() * 25), 128, 96, 0, 0, W, H);
    c.globalAlpha = 1;
    c.fillStyle = `rgba(190, 217, 228, ${0.32 * strength})`;
    c.fillRect(0, bandY, W, 3);
    c.globalAlpha = strength;
    c.drawImage(this.scanlines, 0, 0);
    c.restore();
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
