import {
  AnimationMixer,
  Box3,
  BufferAttribute,
  BufferGeometry,
  Group,
  Matrix4,
  Mesh,
  SkinnedMesh,
  type AnimationClip,
  type Material,
  type Object3D,
} from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";

/**
 * The models of the experience map (KayKit city buildings and props,
 * Quaternius people, Kenney trees, palms, furniture and pizza), packed into
 * one file by scripts/town-assets/pack.mjs. Each model is a top-level node
 * named by its key. Background figures are posed; "actor-*" are rigged.
 */
export function loadTownModels(url: string, onProgress?: (event: ProgressEvent) => void): Promise<GLTF> {
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url, onProgress);
}

/** Copies quantized (integer) vertex data into plain floats, so geometry can be transformed and merged. */
function toFloat(geometry: BufferGeometry) {
  for (const [name, attribute] of Object.entries(geometry.attributes)) {
    if (attribute instanceof BufferAttribute && attribute.array instanceof Float32Array) continue;
    const { count, itemSize } = attribute;
    const array = new Float32Array(count * itemSize);
    for (let i = 0; i < count; i++) {
      for (let k = 0; k < itemSize; k++) array[i * itemSize + k] = attribute.getComponent(i, k);
    }
    geometry.setAttribute(name, new BufferAttribute(array, itemSize));
  }
}

export class TownModels {
  private readonly models = new Map<string, Object3D>();
  private readonly clips: AnimationClip[];
  private readonly merged = new Map<string, ModelPart[]>();
  private readonly sizes = new Map<string, { w: number; h: number; d: number; base: number }>();

  constructor(gltf: GLTF) {
    this.clips = gltf.animations;
    gltf.scene.updateMatrixWorld(true);
    for (const node of [...gltf.scene.children]) {
      node.traverse((child) => {
        if (child instanceof Mesh && !(child instanceof SkinnedMesh)) toFloat(child.geometry);
      });
      this.models.set(node.name, node);
    }
  }

  has(key: string) {
    return this.models.has(key);
  }

  /** The keys starting with `prefix`, e.g. "house-". */
  keys(prefix: string) {
    return [...this.models.keys()].filter((key) => key.startsWith(prefix));
  }

  actor(key: string, action: "idle" | "sitting" | "walk") {
    const model = this.models.get(key);
    const clip = this.clips.find((clip) => clip.name === `${key}:${action}`);
    if (!model || !clip) return undefined;
    return { rig: cloneSkinned(model), clip };
  }

  /**
   * A copy of model `key`, its base on the ground and its front facing +z,
   * scaled by `scale`; people are posed in `pose` ("idle" or "sit").
   */
  place(key: string, scale: number, pose?: "idle" | "sit"): Object3D | undefined {
    const model = this.models.get(key);
    if (!model) return undefined;
    const copy = pose ? cloneSkinned(model) : model.clone();
    // Its lowest point on the ground.
    copy.position.set(0, -this.size(key).base * scale, 0);
    copy.rotation.set(0, 0, 0);
    copy.scale.setScalar(scale);
    const wrapper = new Group();
    wrapper.add(copy);
    const clip = pose && this.clips.find((c) => c.name === `${key}:${pose}`);
    if (clip) {
      // Hold one frame of the clip: a pose with no per-frame cost. The mixer
      // is dropped, not stopped (stopping would put the bones back).
      const mixer = new AnimationMixer(copy);
      mixer.clipAction(clip).play();
      mixer.update(0.3);
    }
    return wrapper;
  }

  /**
   * Model `key`'s size, unscaled: width (x), height and depth (z), and `base`,
   * the height of its lowest point (some models dip below their origin, like
   * KayKit's cars' wheels); zero if missing.
   */
  size(key: string) {
    let size = this.sizes.get(key);
    if (!size) {
      const model = this.models.get(key);
      const box = model ? new Box3().setFromObject(model) : new Box3();
      size = box.isEmpty()
        ? { w: 0, h: 0, d: 0, base: 0 }
        : { w: box.max.x - box.min.x, h: box.max.y - box.min.y, d: box.max.z - box.min.z, base: box.min.y };
      this.sizes.set(key, size);
    }
    return size;
  }

  /**
   * Model `key` in its own frame (base on the ground, front +z), for
   * instancing: one merged geometry per material. Empty if it has no meshes.
   */
  parts(key: string): ModelPart[] {
    const cached = this.merged.get(key);
    if (cached) return cached;
    const model = this.models.get(key);
    const byMaterial = new Map<Material, BufferGeometry[]>();
    if (model) {
      // In the model's own frame, lifted so its lowest point is on the ground.
      const inverse = new Matrix4().copy(model.matrixWorld).invert().premultiply(new Matrix4().makeTranslation(0, -this.size(key).base, 0));
      model.traverse((node) => {
        if (!(node instanceof Mesh) || node instanceof SkinnedMesh) return;
        const material = Array.isArray(node.material) ? node.material[0] : node.material;
        const part = node.geometry.index ? node.geometry.toNonIndexed() : node.geometry.clone();
        part.applyMatrix4(new Matrix4().multiplyMatrices(inverse, node.matrixWorld));
        for (const name of Object.keys(part.attributes)) {
          if (!["position", "normal", "uv"].includes(name)) part.deleteAttribute(name);
        }
        // Merged parts need the same attributes: give a missing uv zeros.
        if (!part.getAttribute("uv")) part.setAttribute("uv", new BufferAttribute(new Float32Array(part.getAttribute("position").count * 2), 2));
        const list = byMaterial.get(material) ?? [];
        list.push(part);
        byMaterial.set(material, list);
      });
    }
    const result: ModelPart[] = [];
    for (const [material, list] of byMaterial) {
      const geometry = mergeGeometries(list);
      for (const part of list) part.dispose();
      if (geometry) result.push({ geometry, material });
    }
    this.merged.set(key, result);
    return result;
  }
}

/** One material's share of a model. */
export interface ModelPart {
  geometry: BufferGeometry;
  material: Material;
}
