import { type Mesh, Vector3 } from "three";
import type { Stage, ScreenPoint } from "./Stage";

const UV_CORNERS = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
] as const;

/** Follows the display mesh with a real button, including when the head is posed by bones. */
export class FaceToggle {
  private readonly corners: number[];
  private readonly projected: ScreenPoint[] = UV_CORNERS.map(() => ({
    x: 0,
    y: 0,
    visible: false,
  }));
  private readonly vertex = new Vector3();

  constructor(
    private readonly button: HTMLButtonElement,
    private readonly mesh: Mesh,
    private readonly flipY: boolean,
  ) {
    const uv = mesh.geometry.getAttribute("uv");
    this.corners = uv
      ? UV_CORNERS.map(([dx, dy]) => {
          let corner = 0;
          let best = -Infinity;
          for (let i = 0; i < uv.count; i++) {
            const score = dx * uv.getX(i) + dy * uv.getY(i);
            if (score > best) {
              best = score;
              corner = i;
            }
          }
          return corner;
        })
      : [];
  }

  update(stage: Stage, powered: boolean) {
    if (!powered || this.corners.length === 0) {
      this.button.removeAttribute("data-visible");
      return;
    }

    let left = Infinity;
    let top = Infinity;
    let right = -Infinity;
    let bottom = -Infinity;
    for (const [i, corner] of this.corners.entries()) {
      // getVertexPosition includes the current skinning transform on a SkinnedMesh.
      this.mesh.getVertexPosition(corner, this.vertex).applyMatrix4(this.mesh.matrixWorld);
      const projected = stage.worldToScreen(this.vertex, this.projected[i]!);
      if (!projected.visible) {
        this.button.removeAttribute("data-visible");
        return;
      }
      left = Math.min(left, projected.x);
      top = Math.min(top, projected.y);
      right = Math.max(right, projected.x);
      bottom = Math.max(bottom, projected.y);
    }

    const [a, b, , d] = this.projected;
    const area = (b!.x - a!.x) * (d!.y - a!.y) - (b!.y - a!.y) * (d!.x - a!.x);
    const visible =
      area * (this.flipY ? -1 : 1) > 16 &&
      right > 0 &&
      left < stage.width &&
      bottom > 0 &&
      top < stage.height;
    this.button.toggleAttribute("data-visible", visible);
    if (!visible) return;

    this.button.style.transform = `translate3d(${left.toFixed(1)}px, ${top.toFixed(1)}px, 0)`;
    this.button.style.width = `${(right - left).toFixed(1)}px`;
    this.button.style.height = `${(bottom - top).toFixed(1)}px`;
  }

  destroy() {
    this.button.removeAttribute("data-visible");
    this.button.removeAttribute("style");
  }
}
