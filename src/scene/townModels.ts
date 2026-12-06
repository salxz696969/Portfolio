import {
  AnimationMixer,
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
 * The Kenney models of the experience map (houses, shops, trees, people,
 * furniture, pizza), packed into one file by scripts/town-assets/pack.mjs.
 * Each model is a top-level node named by its key; people carry "<key>:idle"
 * and "<key>:sit" clips.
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
  private readonly merged = new Map<string, { geometry: BufferGeometry; material: Material } | null>();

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

  /**
   * A copy of model `key`, its base on the ground and its front facing +z,
   * scaled by `scale`; people are posed in `pose` ("idle" or "sit").
   */
  place(key: string, scale: number, pose?: "idle" | "sit"): Object3D | undefined {
    const model = this.models.get(key);
    if (!model) return undefined;
    const copy = pose ? cloneSkinned(model) : model.clone();
    copy.position.set(0, 0, 0);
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
   * Model `key` as one geometry in the model's own frame (base on the
   * ground, front +z), for instancing, with the material of its first mesh;
   * null if it has none.
   */
  geometry(key: string): { geometry: BufferGeometry; material: Material } | null {
    if (this.merged.has(key)) return this.merged.get(key)!;
    const model = this.models.get(key);
    let result: { geometry: BufferGeometry; material: Material } | null = null;
    if (model) {
      const inverse = new Matrix4().copy(model.matrixWorld).invert();
      const parts: BufferGeometry[] = [];
      let material: Material | null = null;
      model.traverse((node) => {
        if (!(node instanceof Mesh) || node instanceof SkinnedMesh) return;
        material ??= Array.isArray(node.material) ? node.material[0] : node.material;
        const part = node.geometry.index ? node.geometry.toNonIndexed() : node.geometry.clone();
        part.applyMatrix4(new Matrix4().multiplyMatrices(inverse, node.matrixWorld));
        for (const name of Object.keys(part.attributes)) {
          if (!["position", "normal", "uv"].includes(name)) part.deleteAttribute(name);
        }
        parts.push(part);
      });
      const geometry = parts.length ? mergeGeometries(parts) : null;
      for (const part of parts) part.dispose();
      if (geometry && material) result = { geometry, material };
    }
    this.merged.set(key, result);
    return result;
  }
}
