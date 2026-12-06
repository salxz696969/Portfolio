// Quaternius's Man and Woman Casual (CC0), downloaded as man.glb and woman.glb:
// https://poly.pizza/m/HMnuH5geEG and https://poly.pizza/m/jpKRgGDxhk
// Run with a directory containing those originals to update the existing town pack.
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTMeshoptCompression } from "@gltf-transform/extensions";
import { dedup, joinPrimitives, mergeDocuments, prune, quantize, reorder, resample, unpartition } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

export async function addPeople(target, scene, io, directory) {
  for (const key of ["man", "woman"]) {
    const source = await io.read(join(directory, key + ".glb"));
    const rig = source.getRoot().listScenes()[0].listChildren()[0];
    rig.setName("actor-" + key);
    const buffer = source.getRoot().listBuffers()[0];
    const material = source.createMaterial("Clothes and skin");
    for (const mesh of source.getRoot().listMeshes()) {
      const parts = mesh.listPrimitives();
      for (const part of parts) {
        // Keep the original colours while drawing the whole skinned figure once.
        const count = part.getAttribute("POSITION").getCount();
        const color = part.getMaterial().getBaseColorFactor().slice(0, 3);
        const colors = new Float32Array(count * 3);
        for (let i = 0; i < count; i++) colors.set(color, i * 3);
        part.setMaterial(material);
        part.setAttribute("COLOR_0", source.createAccessor().setType("VEC3").setArray(colors).setBuffer(buffer));
      }
      mesh.addPrimitive(joinPrimitives(parts));
      for (const part of parts) part.dispose();
    }
    for (const clip of source.getRoot().listAnimations()) {
      const action = clip.getName().split("_").at(-1).toLowerCase();
      if (["idle", "walk", "sitting"].includes(action)) clip.setName("actor-" + key + ":" + action);
      else clip.dispose();
    }
    await source.transform(
      resample(),
      prune(),
      reorder({ encoder: MeshoptEncoder, target: "size" }),
      quantize({ pattern: /^(POSITION|NORMAL|COLOR|WEIGHTS)_0$|^(POSITION|NORMAL)$/ }),
    );
    const copies = mergeDocuments(target, source);
    scene.addChild(copies.get(rig));
    copies.get(source.getRoot().listScenes()[0]).dispose();
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const directory = process.argv[2];
  if (!directory) throw new Error("Usage: node scripts/town-assets/pack-people.mjs <character glb dir>");

  await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });
  const file = "public/town/town.glb";
  const target = await io.read(file);
  const root = target.getRoot();
  const scene = root.getDefaultScene() ?? root.listScenes()[0];
  for (const node of scene.listChildren()) {
    if (/^(actor-|walk-)/.test(node.getName())) node.dispose();
  }
  for (const clip of root.listAnimations()) {
    if (clip.getName().startsWith("actor-")) clip.dispose();
  }
  await addPeople(target, scene, io, directory);
  await target.transform(dedup(), prune(), unpartition());
  target.createExtension(EXTMeshoptCompression)
    .setRequired(true)
    .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
  await io.write(file, target);
}
