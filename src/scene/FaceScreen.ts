import { CanvasTexture, SRGBColorSpace } from "three";
import { rgba, scenePalette } from "./palette";

export type ScreenMode = "off" | "face";
/** "photo": Visal's photo on a cyan display. "simple": glowing robot eyes and a mouth. */
export type FaceStyle = "photo" | "simple";

const W = 512;
const H = 384;

/** The screen's lit colour: the palette accent. */
const lit = () => scenePalette().accent;

/** The robot's face display, drawn on a 2D canvas and used as a texture. */
export class FaceScreen {
  readonly texture: CanvasTexture;
  mode: ScreenMode = "off";
  /** The simple face smiles with closed eyes while this is set (e.g. waving). */
  happy = false;

  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly scanlines: HTMLCanvasElement;
  private readonly style: FaceStyle;
  /** The profile photo, already fitted to the display (`fitPhoto`). */
  private face: HTMLCanvasElement | null = null;
  private aboutPortrait = false;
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
   * @param flipY False for meshes with glTF-style UVs (origin at the top left).
   */
  constructor(
    faceUrl: string,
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

    // Decoded off the main thread and shrunk once to its size on the display:
    // the full photo, scaled down 30 times a second, stalled the first frame
    // it showed and kept phones busy after.
    const img = new Image();
    img.src = faceUrl;
    img
      .decode()
      .then(() => {
        this.face = fitPhoto(img);
        this.sinceDraw = 1;
      })
      .catch(() => undefined);

    this.draw(0);
  }

  setMode(mode: ScreenMode) {
    if (mode === this.mode) return;
    this.mode = mode;
    this.modeTime = 0;
    if (mode === "face") this.glitch = 1;
    this.sinceDraw = 1;
  }

  setAboutPortrait(visible: boolean) {
    const show = this.style === "simple" && visible && this.face !== null && this.mode === "face";
    if (show === this.aboutPortrait) return;
    this.aboutPortrait = show;
    this.sinceDraw = 1;
  }

  /** Short glitch burst, e.g. when the robot lands or does a trick. */
  kick(amount = 0.6) {
    this.glitch = Math.max(this.glitch, amount);
  }

  update(dt: number, time: number) {
    this.modeTime += dt;
    this.glitch = Math.max(0, this.glitch - dt * 2.2);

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
    else if (this.style === "photo" || this.aboutPortrait) this.drawFace(time);
    else this.drawSimple(time);

    if (this.glitch > 0.02) this.drawGlitch();

    // Glass reflection over everything.
    c.drawImage(this.layer("glass", drawGlass), 0, 0);
    c.restore();
  }

  /**
   * The display's parts that only change with the accent (backgrounds, grid,
   * vignette, glass), drawn once on their own canvases and copied in: redrawn
   * 30 times a second they cost phones more than everything else on it.
   */
  private readonly layers = new Map<string, HTMLCanvasElement>();

  private layer(name: string, paint: (c: CanvasRenderingContext2D, accent: string) => void) {
    const accent = lit();
    const key = `${name}:${accent}`;
    let canvas = this.layers.get(key);
    if (!canvas) {
      for (const old of this.layers.keys()) if (old.startsWith(`${name}:`)) this.layers.delete(old);
      canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      paint(canvas.getContext("2d")!, accent);
      this.layers.set(key, canvas);
    }
    return canvas;
  }

  private drawOff() {
    const c = this.ctx;
    c.fillStyle = "#020814";
    c.fillRect(0, 0, W, H);
  }

  /** Two glowing eyes and a mouth on a dark display. */
  private drawSimple(time: number) {
    const c = this.ctx;
    c.drawImage(this.layer("simple", drawSimpleBackdrop), 0, 0);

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

    c.drawImage(this.layer("face", drawFaceBackdrop), 0, 0);

    // Reveal: a scan line wipes the face in from the top.
    const reveal = this.aboutPortrait ? 1 : Math.min(1, t / 0.4);
    const wipeY = reveal * (H + 20);
    const photo = this.face;
    if (photo) {
      c.save();
      c.beginPath();
      c.rect(0, 0, W, wipeY);
      c.clip();
      c.drawImage(photo, 0, 0);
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
    this.ctx.drawImage(this.layer("vignette", drawVignette), 0, 0);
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

/** The photo centred on a clear display-sized canvas, a little in from the edges. */
function fitPhoto(photo: HTMLImageElement) {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext("2d")!;
  c.imageSmoothingQuality = "high";
  const padding = 12;
  const scale = Math.min((W - padding * 2) / photo.naturalWidth, (H - padding * 2) / photo.naturalHeight);
  const width = photo.naturalWidth * scale;
  const height = photo.naturalHeight * scale;
  c.drawImage(photo, (W - width) / 2, (H - height) / 2, width, height);
  return canvas;
}

/** The simple face's display: a dark radial glow and a dot grid in the accent. */
function drawSimpleBackdrop(c: CanvasRenderingContext2D, accent: string) {
  const bg = c.createRadialGradient(W / 2, H * 0.47, 20, W / 2, H / 2, W * 0.65);
  bg.addColorStop(0, "#0d2d5c");
  bg.addColorStop(1, "#020b1e");
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);
  c.fillStyle = rgba(accent, 0.09);
  for (let y = 8; y < H; y += 16) for (let x = 8; x < W; x += 16) c.fillRect(x - 1, y - 1, 2, 2);
}

/** The photo's display: a cyan radial glow and a line grid in the accent. */
function drawFaceBackdrop(c: CanvasRenderingContext2D, accent: string) {
  const bg = c.createRadialGradient(W / 2, H * 0.42, 20, W / 2, H / 2, W * 0.62);
  bg.addColorStop(0, "#0d4a7a");
  bg.addColorStop(1, "#021230");
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);
  c.strokeStyle = rgba(accent, 0.07);
  c.lineWidth = 1;
  c.beginPath();
  for (let x = 16; x < W; x += 32) {
    c.moveTo(x, 0);
    c.lineTo(x, H);
  }
  for (let y = 16; y < H; y += 32) {
    c.moveTo(0, y);
    c.lineTo(W, y);
  }
  c.stroke();
}

function drawVignette(c: CanvasRenderingContext2D) {
  const vig = c.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.66);
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(0,0,0,0.5)");
  c.fillStyle = vig;
  c.fillRect(0, 0, W, H);
}

function drawGlass(c: CanvasRenderingContext2D) {
  const g = c.createLinearGradient(0, 0, W * 0.6, H);
  g.addColorStop(0, "rgba(255,255,255,0.10)");
  g.addColorStop(0.35, "rgba(255,255,255,0.02)");
  g.addColorStop(0.36, "rgba(255,255,255,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
}
