// Compresses the exported robot.glb for the web without a visible change:
// drops the vertex colours (the export writes all-white ones), then quantizes
// and packs the geometry with meshopt (EXT_meshopt_compression, decoded by
// three's MeshoptDecoder in ModelRobot.ts). Textures and the pose clip stay.
//
//   node scripts/robot-model/compress-glb.mjs <in.glb> [out.glb]   (out defaults to in)
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { meshopt, prune } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import { statSync } from "node:fs";

const [input, output = input] = process.argv.slice(2);
if (!input) {
  console.error("Usage: node scripts/robot-model/compress-glb.mjs <in.glb> [out.glb]");
  process.exit(2);
}

await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });

const before = statSync(input).size;
const document = await io.read(input);
for (const mesh of document.getRoot().listMeshes()) {
  for (const primitive of mesh.listPrimitives()) {
    for (const semantic of primitive.listSemantics()) {
      if (semantic.startsWith("COLOR_")) primitive.setAttribute(semantic, null);
    }
  }
}
// keepAttributes: the face screen's UVs look unused (no texture in the file) but
// carry the FaceScreen canvas at runtime.
await document.transform(prune({ keepAttributes: true }), meshopt({ encoder: MeshoptEncoder, level: "high" }));
await io.write(output, document);
console.log(`${input}: ${before} → ${statSync(output).size} bytes, written to ${output}`);
