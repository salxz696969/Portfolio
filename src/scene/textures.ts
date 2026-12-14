import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";
import { rgba } from "./palette";
import { ROAD_PLACES } from "./townLayout";

function canvasTexture(
  width: number,
  height: number,
  paint: (c: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext("2d")!);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Soft round glow, for under-car and headlight light pools. `color` is a "#rrggbb" hex. */
export function radialGlow(color: string, strength = 0.6) {
  return canvasTexture(256, 256, (c) => {
    const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, rgba(color, strength));
    g.addColorStop(0.5, rgba(color, strength * 0.25));
    g.addColorStop(1, rgba(color, 0));
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
  });
}

/**
 * A building's walls: `wall` coloured, with a grid of dark windows, and the
 * matching glow map (white where a window is lit at night, about `lit` of them).
 */
export function facadeTextures(
  wall: string,
  columns: number,
  rows: number,
  random: () => number,
  lit = 0.55,
) {
  const width = 32 * columns;
  const height = 48 * rows;
  const lights: boolean[] = [];
  const cell = (c: CanvasRenderingContext2D, x: number, y: number) =>
    c.fillRect(x * 32 + 7, y * 48 + 10, 18, 26);
  const map = canvasTexture(width, height, (c) => {
    c.fillStyle = wall;
    c.fillRect(0, 0, width, height);
    c.fillStyle = "rgba(0, 0, 0, 0.12)";
    for (let y = 0; y < rows; y++) c.fillRect(0, y * 48 + 44, width, 3);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < columns; x++) {
        lights.push(random() < lit);
        c.fillStyle = "#2f3d52";
        cell(c, x, y);
        c.fillStyle = "rgba(190, 225, 255, 0.35)";
        c.fillRect(x * 32 + 7, y * 48 + 10, 7, 26);
      }
    }
  });
  const glow = canvasTexture(width, height, (c) => {
    c.fillStyle = "#000";
    c.fillRect(0, 0, width, height);
    c.fillStyle = "#fff";
    lights.forEach((on, i) => {
      if (on) cell(c, i % columns, Math.floor(i / columns));
    });
  });
  return { map, glow };
}

/** The road's dashed centre line, white paint: one dash per 4 units of road. */
export function routeTexture() {
  const texture = canvasTexture(16, 64, (c) => {
    c.clearRect(0, 0, 16, 64);
    c.fillStyle = "#ffffff";
    c.fillRect(0, 8, 16, 40);
  });
  texture.wrapT = RepeatWrapping;
  return texture;
}

/**
 * A canvas texture with lettering, which paints itself again once the fonts
 * load (`userData.redraw`, called through `Kit.redrawLettering`).
 */
function letteredTexture(width: number, height: number, paint: (c: CanvasRenderingContext2D) => void) {
  const texture = canvasTexture(width, height, paint);
  texture.userData.redraw = () => {
    const c = (texture.image as HTMLCanvasElement).getContext("2d")!;
    c.clearRect(0, 0, width, height);
    paint(c);
    texture.needsUpdate = true;
  };
  return texture;
}

/** One line of lettering on a plain ground: a building's name, a sign. */
export function wordmarkTexture(
  text: string,
  font: string,
  { ground, ink, weight = 600, width = 512, height = 96, size = 0.62 }: { ground: string; ink: string; weight?: number; width?: number; height?: number; size?: number },
) {
  return letteredTexture(width, height, (c) => {
    c.fillStyle = ground;
    c.fillRect(0, 0, width, height);
    c.fillStyle = ink;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = `${weight} ${Math.round(height * size)}px ${font}`;
    c.fillText(text, width / 2, height / 2 + height * 0.03, width * 0.92);
  });
}

/** The tutoring slide: a JavaScript lesson, code and all. */
export function jsSlideTexture(sans: string, mono: string) {
  return letteredTexture(512, 288, (c) => {
    c.fillStyle = "#1e2230";
    c.fillRect(0, 0, 512, 288);
    // The JS badge and the lesson's title.
    c.fillStyle = "#f7df1e";
    c.fillRect(28, 24, 58, 58);
    c.fillStyle = "#1e2230";
    c.font = `700 30px ${sans}`;
    c.textAlign = "right";
    c.textBaseline = "alphabetic";
    c.fillText("JS", 80, 74);
    c.textAlign = "left";
    c.fillStyle = "#ffffff";
    c.font = `700 32px ${sans}`;
    c.fillText("JavaScript: functions", 102, 64);
    c.fillStyle = "#2a3042";
    c.fillRect(28, 104, 456, 156);
    const lines: [string, string][][] = [
      [["const ", "#c792ea"], ["greet", "#82aaff"], [" = (", "#e6e6e6"], ["name", "#f78c6c"], [") => {", "#e6e6e6"]],
      [["  return ", "#c792ea"], ["`Hello, ${name}!`", "#c3e88d"], [";", "#e6e6e6"]],
      [["};", "#e6e6e6"]],
      [["console", "#e6e6e6"], [".log(", "#e6e6e6"], ["greet", "#82aaff"], ["(", "#e6e6e6"], ['"CADT"', "#c3e88d"], ["));", "#e6e6e6"]],
    ];
    c.font = `500 21px ${mono}`;
    lines.forEach((line, row) => {
      let x = 46;
      for (const [text, colour] of line) {
        c.fillStyle = colour;
        c.fillText(text, x, 140 + row * 34);
        x += c.measureText(text).width;
      }
    });
  });
}

/** The team's pitch on the hall's screen: KOMPLEX, the project that came second. */
export function pitchSlideTexture(sans: string) {
  return letteredTexture(512, 288, (c) => {
    const ground = c.createLinearGradient(0, 0, 512, 288);
    ground.addColorStop(0, "#151129");
    ground.addColorStop(1, "#2b2160");
    c.fillStyle = ground;
    c.fillRect(0, 0, 512, 288);
    // The K logo.
    c.fillStyle = "#ffffff";
    c.beginPath();
    c.roundRect(206, 44, 100, 100, 20);
    c.fill();
    c.fillStyle = "#2b2160";
    c.font = `800 74px ${sans}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("K", 256, 98);
    c.fillStyle = "#ffffff";
    c.font = `800 48px ${sans}`;
    c.fillText("KOMPLEX", 256, 190);
    c.fillStyle = "#b7aef5";
    c.font = `500 20px ${sans}`;
    c.fillText("STEM lessons for Cambodian students", 256, 236);
  });
}

/** The mentor's whiteboard: the app the team is building, boxes and arrows in marker. */
export function whiteboardTexture(sans: string) {
  return letteredTexture(384, 192, (c) => {
    c.fillStyle = "#fbfbf8";
    c.fillRect(0, 0, 384, 192);
    c.lineWidth = 4;
    c.lineJoin = "round";
    c.font = `600 22px ${sans}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    const node = (x: number, label: string, colour: string) => {
      c.strokeStyle = colour;
      c.fillStyle = colour;
      c.strokeRect(x - 46, 40, 92, 50);
      c.fillText(label, x, 66);
    };
    const arrow = (from: number, to: number) => {
      c.strokeStyle = "#333a44";
      c.beginPath();
      c.moveTo(from, 65);
      c.lineTo(to, 65);
      c.moveTo(to - 10, 57);
      c.lineTo(to, 65);
      c.lineTo(to - 10, 73);
      c.stroke();
    };
    node(66, "App", "#2f6fd6");
    node(192, "API", "#d23c3c");
    node(318, "DB", "#2c9a5a");
    arrow(114, 144);
    arrow(240, 270);
    // A short checklist underneath.
    c.textAlign = "left";
    c.fillStyle = "#333a44";
    c.font = `500 18px ${sans}`;
    ["✓ plan the screens", "✓ split the tasks", "→ demo on Friday"].forEach((line, i) => c.fillText(line, 28 + i * 118, 140 + (i % 2) * 26, 118));
  });
}

/** A task board: To do, Doing and Done, with sticky notes. */
export function taskBoardTexture(sans: string) {
  return letteredTexture(384, 192, (c) => {
    c.fillStyle = "#fbfbf8";
    c.fillRect(0, 0, 384, 192);
    c.fillStyle = "#333a44";
    c.font = `600 18px ${sans}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    const notes = ["#ffd66b", "#9fd4ff", "#ffb3c7", "#b8e994"];
    ["To do", "Doing", "Done"].forEach((title, column) => {
      const x = 16 + column * 120;
      c.fillStyle = "#333a44";
      c.fillText(title, x + 56, 22);
      if (column) c.fillRect(x - 6, 12, 3, 168);
      for (let i = 0; i < 4 - column; i++) {
        c.fillStyle = notes[(i + column) % notes.length]!;
        c.fillRect(x + (i % 2) * 56, 42 + Math.floor(i / 2) * 64, 48, 48);
      }
    });
  });
}

/**
 * The white screens across the Innovation Center's ground floor: a
 * Khmer-style lattice of lozenges with a flower in each.
 */
export function latticeTexture() {
  return canvasTexture(128, 256, (c) => {
    c.fillStyle = "#7f868d";
    c.fillRect(0, 0, 128, 256);
    c.strokeStyle = "#fbfbf9";
    c.fillStyle = "#fbfbf9";
    c.lineWidth = 9;
    for (let row = 0; row < 4; row++) {
      const y = row * 64 + 32;
      c.beginPath();
      c.moveTo(64, y - 34);
      c.lineTo(98, y);
      c.lineTo(64, y + 34);
      c.lineTo(30, y);
      c.closePath();
      c.stroke();
      c.beginPath();
      c.arc(64, y, 9, 0, Math.PI * 2);
      c.fill();
    }
    c.fillRect(0, 0, 10, 256);
    c.fillRect(118, 0, 10, 256);
  });
}

/** Khmer above the translated name, as on Cambodia's boundary and built-up area signs. */
export function placeSignTexture(place: keyof typeof ROAD_PLACES, name: string, font: string) {
  const { khmer, latin } = ROAD_PLACES[place];
  const city = place === "city";
  const width = 480;
  const height = 198;
  return canvasTexture(width, height, (c) => {
    c.fillStyle = city ? "#f7f4ed" : "#234e85";
    c.fillRect(0, 0, width, height);
    c.strokeStyle = city ? "#bd3b35" : "#f6f5ef";
    c.lineWidth = city ? 13 : 5;
    c.beginPath();
    c.roundRect(11, 11, width - 22, height - 22, 10);
    c.stroke();
    c.fillStyle = city ? "#212b33" : "#ffffff";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = `600 64px ${font}`;
    c.fillText(khmer, width / 2, 72, width - 65);
    c.font = `600 45px ${font}`;
    c.fillText(!name || name === khmer ? latin : name.toUpperCase(), width / 2, 140, width - 66);
  });
}
