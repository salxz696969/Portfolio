// Packs the models the experience map uses into one meshopt-compressed file,
// public/town/town.glb. Each model becomes a top-level node named by its key.
//
//   kk-*       KayKit City Builder Bits (CC0, kaylousberg.itch.io): the city's
//              buildings, props and parked cars, all on one texture atlas.
//   stand-*,   Quaternius Background Posed Humans (CC0, via Eclair Assets'
//   sit-*      GLB copy): static background people, with a hairstyle set on the
//              head and their clothes recoloured, so a few poses make a crowd.
//   actor-*    Quaternius Man and Woman Casual (CC0), rigged for animation.
//   the rest   Kenney (CC0): trees, sugar palms, furniture, pizza.
//              sign-post is road-sign-empty from https://kenney.nl/assets/city-kit-roads.
//
// Kenney's furniture is unlit in its kit; it is made lit so the time of day
// reaches it.
//
//   node scripts/town-assets/pack.mjs <kenney dir> <kaykit gltf dir> <humans glb dir> <character glb dir>
//
// <kenney dir> holds the Kenney packs unzipped as x-<pack name>.
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, meshopt, mergeDocuments, prune, unpartition } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import { statSync } from "node:fs";
import { join } from "node:path";
import { addPeople } from "./pack-people.mjs";

const [kenney, kaykit, humans, characters] = process.argv.slice(2);
if (!kenney || !kaykit || !humans || !characters) {
  console.error("Usage: node scripts/town-assets/pack.mjs <kenney dir> <kaykit gltf dir> <humans glb dir> <character glb dir>");
  process.exit(2);
}
const output = "public/town/town.glb";

const glb = (pack, name) => join(kenney, `x-${pack}`, "Models", "GLB format", `${name}.glb`);
const gltf = (pack, name) => join(kenney, `x-${pack}`, "Models", "GLTF format", `${name}.glb`);
const kk = (name) => join(kaykit, `${name}.gltf`);
const human = (name) => join(humans, `${name}.glb`);

const models = [
  ..."ABCDEFGH".split("").map((l) => [`kk-building-${l}`, kk(`building_${l}_withoutBase`)]),
  ...["bench", "bush", "dumpster", "firehydrant", "streetlight", "trafficlight_A", "trash_A", "watertower", "box_A"].map(
    (name) => [`kk-${name.replace(/_A$/, "")}`, kk(name)],
  ),
  ...["car_hatchback", "car_sedan", "car_stationwagon", "car_taxi", "car_police"].map((name) => [
    `kk-${name.replace("_", "-")}`,
    kk(name),
  ]),
  ["tree-large", glb("city-kit-suburban", "tree-large")],
  ["tree-small", glb("city-kit-suburban", "tree-small")],
  ["palm-tall", gltf("nature-kit", "tree_palmTall")],
  ["palm", gltf("nature-kit", "tree_palm")],
  ["palm-bend", gltf("nature-kit", "tree_palmBend")],
  ...["desk", "chairDesk", "table", "chair", "computerScreen", "laptop", "bookcaseOpen", "pottedPlant"].map((f) => [
    f,
    gltf("furniture-kit", f),
  ]),
  ["pizza-box", glb("food-kit", "pizza-box")],
  ["pizza", glb("food-kit", "pizza")],
  ["soda-can", glb("food-kit", "soda-can")],
  ["sign-post", glb("city-kit-roads", "road-sign-empty")],
];

// People: pose file, hairstyle file, then one colour set per copy
// (shirt, trousers, hair; skin tones are picked in turn).
const F = "Female_Female Poses_OBJ_Female_";
const M = "Male_Male Poses_OBJ_Male_";
const FH = "Female_Female Hairstyles_OBJ_Female_Hairstyle_";
const MH = "Male_Male Hairstyles_OBJ_Male_Hairstyle_";
const SKIN = [0xc68e64, 0xa8734f, 0xd9a47c, 0x8d5a3b];
const people = [
  ["stand", `${F}Standing`, `${FH}1`, [[0x4f8fe0, 0x2c3445, 0x1f1a17], [0xf08fb3, 0x3b4a66, 0x2b2118]]],
  ["stand", `${F}Standing_Hips`, `${FH}3`, [[0xf2c14e, 0x3f3a36, 0x1f1a17], [0xffffff, 0x2f5fb3, 0x3a2a20]]],
  ["stand", "Female_Female Poses_OBJ_Woman_Standing_Waving", `${FH}2`, [[0x5cb87a, 0x2c3445, 0x1f1a17]]],
  ["stand", `${M}Standing`, `${MH}1`, [[0xe0644f, 0x2c3445, 0x1f1a17], [0xffffff, 0x1f2a44, 0x1f1a17]]],
  ["stand", `${M}Standing_Hips`, `${MH}2`, [[0x3fb6b2, 0x4a4036, 0x2b2118], [0x9b6fd6, 0x2c3445, 0x1f1a17]]],
  ["stand", `${M}Standing_Waving`, `${MH}4`, [[0x52c2ff, 0x2c3445, 0x1f1a17]]],
  ["sit", `${F}Sitting`, `${FH}1`, [[0xf08fb3, 0x2c3445, 0x1f1a17], [0x4f8fe0, 0x3f3a36, 0x2b2118]]],
  ["sit", `${F}Sitting_Cheering`, `${FH}4`, [[0xf2c14e, 0x2f5fb3, 0x1f1a17]]],
  ["sit", `${M}Sitting`, `${MH}3`, [[0xffffff, 0x1f2a44, 0x1f1a17], [0xe0644f, 0x2c3445, 0x1f1a17]]],
  ["sit", `${M}Sitting_Cheering`, `${MH}1`, [[0x5cb87a, 0x3b4a66, 0x2b2118]]],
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

/** Merges file `file` into the packed document and returns its scene, emptied of animations. */
async function merge(file) {
  const source = await io.read(file);
  for (const clip of source.getRoot().listAnimations()) clip.dispose();
  const map = mergeDocuments(target, source);
  return map.get(source.getRoot().listScenes()[0]);
}

for (const [key, file] of models.slice(1)) {
  const merged = await merge(file);
  holders.push(collect(key, merged));
  merged.dispose();
}

/** Every mesh node under `node`, by name. */
function meshes(node) {
  const out = new Map();
  node.traverse((child) => {
    if (child.getMesh()) out.set(child.getName(), child);
  });
  return out;
}

/** Middle of the head: the skin above the shirt, close to the body's axis (not a raised hand). */
function headCentre(parts) {
  const positions = (name) => parts.get(name).getMesh().listPrimitives()[0].getAttribute("POSITION");
  const shirt = positions("Shirt");
  const skin = positions("Skin");
  const point = [0, 0, 0];
  let axisX = 0;
  let axisZ = 0;
  let shirtTop = -Infinity;
  for (let i = 0; i < shirt.getCount(); i++) {
    shirt.getElement(i, point);
    axisX += point[0] / shirt.getCount();
    axisZ += point[2] / shirt.getCount();
    shirtTop = Math.max(shirtTop, point[1]);
  }
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < skin.getCount(); i++) {
    skin.getElement(i, point);
    if (point[1] < shirtTop - 0.15 || Math.hypot(point[0] - axisX, point[2] - axisZ) > 0.45) continue;
    for (let k = 0; k < 3; k++) {
      min[k] = Math.min(min[k], point[k]);
      max[k] = Math.max(max[k], point[k]);
    }
  }
  return [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2];
}

const rgb = (hex) => [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255, 1];
// glTF colours are linear; these are picked in sRGB.
const linear = (hex) => rgb(hex).map((c, i) => (i === 3 ? c : c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
const counts = { stand: 0, sit: 0 };
for (const [pose, body, hair, looks] of people) {
  const bodyScene = await merge(human(body));
  const hairScene = await merge(human(hair));
  const parts = meshes(bodyScene);
  const hairNode = [...meshes(hairScene).values()][0];
  const head = headCentre(parts);
  for (const [shirt, trousers, hairColour] of looks) {
    const skinColour = SKIN[(counts.stand + counts.sit) % SKIN.length];
    const colours = { Shirt: shirt, Pants: trousers, Skin: skinColour, Shoes: 0x2a2522 };
    const holder = target.createNode(`${pose}-${++counts[pose]}`);
    for (const [name, node] of parts) {
      const mesh = target.createMesh(name);
      for (const primitive of node.getMesh().listPrimitives()) {
        const copy = primitive.clone();
        const material = primitive.getMaterial().clone().setBaseColorFactor(linear(colours[name] ?? 0x2a2522));
        mesh.addPrimitive(copy.setMaterial(material.setRoughnessFactor(0.9).setMetallicFactor(0)));
      }
      holder.addChild(target.createNode(name).setMesh(mesh));
    }
    const hairMesh = target.createMesh("Hair");
    for (const primitive of hairNode.getMesh().listPrimitives()) {
      const material = primitive.getMaterial().clone().setBaseColorFactor(linear(hairColour));
      hairMesh.addPrimitive(primitive.clone().setMaterial(material.setRoughnessFactor(0.9).setMetallicFactor(0)));
    }
    holder.addChild(target.createNode("Hair").setMesh(hairMesh).setTranslation(head));
    holders.push(holder);
  }
  bodyScene.dispose();
  hairScene.dispose();
}

for (const holder of holders) scene.addChild(holder);
for (const other of root.listScenes()) if (other !== scene) other.dispose();
await addPeople(target, scene, io, characters);

for (const material of root.listMaterials()) material.setExtension("KHR_materials_unlit", null);
for (const extension of root.listExtensionsUsed()) {
  if (extension.extensionName === "KHR_materials_unlit") extension.dispose();
}

await target.transform(dedup(), prune(), unpartition(), meshopt({ encoder: MeshoptEncoder, level: "high" }));
await io.write(output, target);
console.log(
  `${holders.length + 2} models (${counts.stand} standing, ${counts.sit} seated, 2 rigged people), ` +
    `${(statSync(output).size / 1024).toFixed(0)} KB → ${output}`,
);
