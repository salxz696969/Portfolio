import { InstancedMesh, Matrix4, Mesh, Vector3 } from "three";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { distanceToRoad, nearestDistance } from "./roadPath";
import { BRIDGE_EAST, BRIDGE_WEST, CITY_END, CITY_START, PAVEMENT, ROAD, STREET } from "./townLayout";
import { TownMap } from "./TownMap";

/** Wider than this, it is a building or paving, not a lamp, a moto or a bench. */
const WIDE = 2.4;

describe("TownMap", () => {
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

  it("keeps buildings and paving off the road and its pavements", async () => {
    const map = await TownMap.create(ROAD, { sans: "sans-serif", mono: "monospace" }, undefined, () => Promise.resolve());
    map.group.updateMatrixWorld(true);
    const edge = STREET / 2 + PAVEMENT;
    const spills = new Set<string>();
    const corner = new Vector3();
    const check = (points: Vector3[], what: string) => {
      const xs = points.map((p) => p.x);
      const zs = points.map((p) => p.z);
      const size = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs));
      if (size < WIDE || size > 200) return;
      for (const p of points) {
        const over = edge - distanceToRoad(ROAD, p.x, p.z, 1);
        if (over < 0.15) continue;
        const s = nearestDistance(ROAD, p.x, p.z);
        // The bridge carries the road, and the city's crossings meet it.
        if ((s > BRIDGE_WEST - 1 && s < BRIDGE_EAST + 1) || (s > CITY_START - 2 && s < CITY_END + 2)) continue;
        spills.add(`${what} ${size.toFixed(1)} wide, ${over.toFixed(2)} over at ${s.toFixed(0)}`);
      }
    };
    const matrix = new Matrix4();
    map.group.traverse((node) => {
      // Pools of lamplight and shadows do fall on the road.
      if (!(node instanceof Mesh) || !node.material.depthWrite) return;
      const position = node.geometry.getAttribute("position");
      if (node instanceof InstancedMesh) {
        for (let i = 0; i < node.count; i++) {
          node.getMatrixAt(i, matrix);
          matrix.premultiply(node.matrixWorld);
          const points = [];
          // Its unit shape's footprint, edges included.
          for (const u of [-0.5, -0.25, 0, 0.25, 0.5]) for (const v of [-0.5, 0.5]) points.push(new Vector3(u, 0, v).applyMatrix4(matrix));
          check(points, "building");
        }
      } else if (node.geometry.type === "ExtrudeGeometry") {
        check(Array.from({ length: position.count }, (_, i) => corner.clone().fromBufferAttribute(position, i).applyMatrix4(node.matrixWorld)), "paving");
      }
    });
    expect([...spills]).toEqual([]);
  });
});
