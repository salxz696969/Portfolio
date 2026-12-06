import { InstancedMesh, Line, Material, Mesh, type BufferGeometry, type Object3D, type Texture } from "three";

/** Frees the GPU resources of every mesh and line under `root`. */
export function disposeTree(root: Object3D) {
  const materials = new Set<Material>();
  const geometries = new Set<BufferGeometry>();
  root.traverse((node) => {
    if (!(node instanceof Mesh) && !(node instanceof Line)) return;
    if (node instanceof InstancedMesh) node.dispose();
    geometries.add(node.geometry);
    const list = Array.isArray(node.material) ? node.material : [node.material];
    for (const material of list) materials.add(material);
  });
  for (const geometry of geometries) geometry.dispose();
  for (const material of materials) {
    for (const value of Object.values(material)) {
      if (value && typeof value === "object" && (value as Texture).isTexture) {
        (value as Texture).dispose();
      }
    }
    material.dispose();
  }
}
