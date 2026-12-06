// Packs the Kenney models the experience map uses into one meshopt-compressed
// file, public/town/town.glb. Each model becomes a top-level node named by its
// key; characters keep only their "idle" and "sit" clips, renamed
// "<key>:idle" and "<key>:sit". Furniture is unlit in the kit; it is made lit
// so the time of day reaches it.
//
// The packs (CC0, kenney.nl): City Kit Suburban, City Kit Commercial,
// Mini Characters, Furniture Kit, Food Kit, each unzipped into <kenney dir>
// as x-<pack name>.
//
//   node scripts/town-assets/pack.mjs <kenney dir>
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, meshopt, mergeDocuments, prune, unpartition } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import { statSync } from "node:fs";
import { join } from "node:path";

const [dir] = process.argv.slice(2);
if (!dir) {
  console.error("Usage: node scripts/town-assets/pack.mjs <kenney dir>");
  process.exit(2);
}
const output = "public/town/town.glb";

const glb = (pack, name) => join(dir, `x-${pack}`, "Models", "GLB format", `${name}.glb`);
const gltf = (pack, name) => join(dir, `x-${pack}`, "Models", "GLTF format", `${name}.glb`);

const models = [
  ..."abcdefghjnst".split("").map((l) => [`house-${l}`, glb("city-kit-suburban", `building-type-${l}`)]),
  ["tree-large", glb("city-kit-suburban", "tree-large")],
  ["tree-small", glb("city-kit-suburban", "tree-small")],
  ["fence", glb("city-kit-suburban", "fence-1x3")],
  ["driveway", glb("city-kit-suburban", "driveway-long")],
  ["planter", glb("city-kit-suburban", "planter")],
  ..."acejkn".split("").map((l) => [`shop-${l}`, glb("city-kit-commercial", `building-${l}`)]),
  ..."male-a male-b male-c male-e female-a female-b female-c female-d"
    .split(" ")
    .map((c) => [c, glb("mini-characters", `character-${c}`)]),
  ...["desk", "chairDesk", "table", "chair", "computerScreen", "laptop", "bookcaseOpen", "pottedPlant"].map((f) => [
    f,
    gltf("furniture-kit", f),
  ]),
  ["pizza-box", glb("food-kit", "pizza-box")],
  ["pizza", glb("food-kit", "pizza")],
  ["soda-can", glb("food-kit", "soda-can")],
];

await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });

const target = await io.read(models[0][1]);
const root = target.getRoot();
const scene = root.listScenes()[0];
/** Wraps a scene's nodes in one node named `key`, in the packed scene. */
function collect(key, from) {
  const holder = target.createNode(key);
  for (const node of from.listChildren()) {
    from.removeChild(node);
    holder.addChild(node);
  }
  return holder;
}
const holders = [collect(models[0][0], scene)];

for (const [key, file] of models.slice(1)) {
  const source = await io.read(file);
  for (const clip of source.getRoot().listAnimations()) {
    if (clip.getName() === "idle" || clip.getName() === "sit") clip.setName(`${key}:${clip.getName()}`);
    else clip.dispose();
  }
  const map = mergeDocuments(target, source);
  const merged = map.get(source.getRoot().listScenes()[0]);
  holders.push(collect(key, merged));
  merged.dispose();
}
for (const holder of holders) scene.addChild(holder);

for (const material of root.listMaterials()) material.setExtension("KHR_materials_unlit", null);
for (const extension of root.listExtensionsUsed()) {
  if (extension.extensionName === "KHR_materials_unlit") extension.dispose();
}

await target.transform(dedup(), prune(), unpartition(), meshopt({ encoder: MeshoptEncoder, level: "high" }));
await io.write(output, target);
console.log(`${models.length} models, ${(statSync(output).size / 1024).toFixed(0)} KB → ${output}`);
