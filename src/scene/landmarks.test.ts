import { Mesh, Vector3, type Color, type Material, type Object3D } from "three";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { buildLandmark, Kit } from "./landmarks";

/** A triangle lying square to an axis: the plane it is in, and its box in that plane. */
interface Face {
  plane: string;
  at: number;
  box: [number, number, number, number];
  color: string;
}

const AXES = ["x", "y", "z"] as const;

/** The faces the camera can see: tops, fronts and both sides (it never looks from behind a landmark). */
function visibleFaces(root: Object3D): Face[] {
  const faces: Face[] = [];
  const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
  const normal = new Vector3();
  root.updateMatrixWorld(true);
  root.traverse((node) => {
    if (!(node instanceof Mesh) || Array.isArray(node.material)) return;
    const material = node.material as Material & { color?: Color };
    if (!material.depthWrite) return;
    const color = material.color?.getHexString() ?? "";
    const { index } = node.geometry;
    const position = node.geometry.getAttribute("position");
    const count = index ? index.count : position.count;
    for (let i = 0; i < count; i += 3) {
      [a, b, c].forEach((corner, k) => {
        corner.fromBufferAttribute(position, index ? index.getX(i + k) : i + k).applyMatrix4(node.matrixWorld);
      });
      normal.subVectors(b, a).cross(new Vector3().subVectors(c, a)).normalize();
      const axis = AXES.find((name) => Math.abs(normal[name]) > 0.99999);
      if (!axis || (normal[axis] < 0 && axis !== "x")) continue;
      const [u, v] = AXES.filter((name) => name !== axis) as [(typeof AXES)[number], (typeof AXES)[number]];
      faces.push({
        plane: `${normal[axis] > 0 ? "+" : "-"}${axis}`,
        at: a[axis],
        box: [Math.min(a[u], b[u], c[u]), Math.max(a[u], b[u], c[u]), Math.min(a[v], b[v], c[v]), Math.max(a[v], b[v], c[v])],
        color,
      });
    }
  });
  return faces;
}

/** Pairs of differently coloured faces in the same place, which flicker as the camera moves. */
function sharedFaces(root: Object3D): string[] {
  const faces = visibleFaces(root).sort((a, b) => a.plane.localeCompare(b.plane) || a.at - b.at);
  const found = new Set<string>();
  faces.forEach((a, i) => {
    for (let j = i + 1; j < faces.length; j++) {
      const b = faces[j]!;
      if (b.plane !== a.plane || b.at - a.at > 0.002) break;
      if (a.color === b.color) continue;
      const wide = Math.min(a.box[1], b.box[1]) - Math.max(a.box[0], b.box[0]);
      const high = Math.min(a.box[3], b.box[3]) - Math.max(a.box[2], b.box[2]);
      if (wide > 0.02 && high > 0.02) found.add(`${a.plane} ${a.at.toFixed(2)}: ${a.color} and ${b.color}`);
    }
  });
  return [...found];
}

describe("landmarks", () => {
  beforeAll(() => {
    // Canvas textures: a 2D context that takes any call.
    const context: unknown = new Proxy(() => undefined, {
      get: (_, key) => (key === "measureText" ? () => ({ width: 10 }) : key === Symbol.toPrimitive ? () => 0 : context),
      set: () => true,
      apply: () => context,
    });
    vi.stubGlobal("document", { createElement: () => ({ width: 1, height: 1, getContext: () => context }) });
  });
  afterAll(() => {
    vi.unstubAllGlobals();
  });

  it.each(["home", "school", "tutor", "office", "mentor", "party"] as const)("%s has no two colours sharing a face", (kind) => {
    const { group } = buildLandmark(kind, new Kit(), { sans: "sans-serif", mono: "monospace" });
    expect(sharedFaces(group)).toEqual([]);
  });
});
