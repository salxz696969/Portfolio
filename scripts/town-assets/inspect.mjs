// Prints each GLB's size, meshes, materials, skins and animations.
// Usage: node scripts/town-assets/inspect.mjs <file.glb>...
import { NodeIO } from "@gltf-transform/core";
import { getBounds } from "@gltf-transform/core";

const io = new NodeIO();
for (const file of process.argv.slice(2)) {
  try {
    const doc = await io.read(file);
    const root = doc.getRoot();
    const scene = root.getDefaultScene() ?? root.listScenes()[0];
    const { min, max } = getBounds(scene);
    const size = max.map((v, i) => (v - min[i]).toFixed(2)).join(" x ");
    const textures = root.listTextures().map((t) => t.getURI() || t.getName()).join(",");
    console.log(
      `${file.split(/[\\/]/).pop()}: size ${size} (min y ${min[1].toFixed(2)}), meshes ${root.listMeshes().length}, ` +
        `materials ${root.listMaterials().length}, skins ${root.listSkins().length}, ` +
        `anims [${root.listAnimations().map((a) => a.getName()).join(",")}], tex [${textures}]`,
    );
  } catch (error) {
    console.log(`${file}: ERROR ${error.message}`);
  }
}
