// Shrinks the exported robot.glb without changing how it looks or moves:
// - drops vertex colours (the export writes all-white COLOR_0/COLOR_1, which
//   only make three.js multiply by one);
// - stores normals as bytes, UVs as 16-bit and skin weights as bytes
//   (KHR_mesh_quantization, read natively by three's GLTFLoader);
// - leaves positions, indices, the skin, the pose clip and textures as they are.
//
//   node scripts/robot-model/slim-glb.mjs <in.glb> [out.glb]   (out defaults to in)
import { readFileSync, writeFileSync } from "node:fs";

const [input, output = input] = process.argv.slice(2);
if (!input) {
  console.error("Usage: node scripts/robot-model/slim-glb.mjs <in.glb> [out.glb]");
  process.exit(2);
}

const glb = readFileSync(input);
if (glb.readUInt32LE(0) !== 0x46546c67) throw new Error(`${input} is not a GLB file`);
const jsonLength = glb.readUInt32LE(12);
const gltf = JSON.parse(glb.subarray(20, 20 + jsonLength).toString("utf8"));
const binStart = 20 + jsonLength + 8;
const bin = glb.subarray(binStart, binStart + glb.readUInt32LE(20 + jsonLength));

const SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const TYPED = {
  5120: Int8Array,
  5121: Uint8Array,
  5122: Int16Array,
  5123: Uint16Array,
  5125: Uint32Array,
  5126: Float32Array,
};
const NORM = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 };

/** An accessor's values as floats (normalized integers scaled to 0…1 or -1…1). */
function readFloats(index) {
  const accessor = gltf.accessors[index];
  if (accessor.sparse) throw new Error(`Accessor ${index} is sparse`);
  const view = gltf.bufferViews[accessor.bufferView];
  const n = SIZE[accessor.type];
  const Typed = TYPED[accessor.componentType];
  const stride = view.byteStride || n * Typed.BYTES_PER_ELEMENT;
  const base = (view.byteOffset || 0) + (accessor.byteOffset || 0);
  const scale = accessor.normalized ? NORM[accessor.componentType] : 1;
  const out = new Float32Array(accessor.count * n);
  for (let i = 0; i < accessor.count; i++) {
    const values = new Typed(bin.buffer.slice(
      bin.byteOffset + base + i * stride,
      bin.byteOffset + base + i * stride + n * Typed.BYTES_PER_ELEMENT,
    ));
    for (let k = 0; k < n; k++) out[i * n + k] = values[k] / scale;
  }
  return out;
}

/** New bufferViews hold their bytes in `data` until the binary is rebuilt. */
function addAccessor({ data, stride, componentType, type, count, extra = {} }) {
  gltf.bufferViews.push({ buffer: 0, byteLength: data.length, byteStride: stride, target: 34962, data });
  gltf.accessors.push({ bufferView: gltf.bufferViews.length - 1, componentType, normalized: true, type, count, ...extra });
  return gltf.accessors.length - 1;
}

function quantizeNormals(index) {
  const v = readFloats(index);
  const count = v.length / 3;
  const data = Buffer.alloc(count * 4); // 3 bytes + 1 padding: attributes align to 4 bytes
  for (let i = 0; i < count; i++) {
    for (let k = 0; k < 3; k++) data.writeInt8(Math.round(Math.max(-1, Math.min(1, v[i * 3 + k])) * 127), i * 4 + k);
  }
  return addAccessor({ data, stride: 4, componentType: 5120, type: "VEC3", count });
}

function quantizeUvs(index) {
  const v = readFloats(index);
  if (v.some((x) => x < 0 || x > 1)) return index; // only 0…1 UVs fit unsigned normalized shorts
  const data = Buffer.alloc(v.length * 2);
  v.forEach((x, i) => data.writeUInt16LE(Math.round(x * 65535), i * 2));
  return addAccessor({ data, stride: 4, componentType: 5123, type: "VEC2", count: v.length / 2 });
}

function quantizeWeights(index) {
  const v = readFloats(index);
  const count = v.length / 4;
  const data = Buffer.alloc(count * 4);
  for (let i = 0; i < count; i++) {
    const w = [0, 1, 2, 3].map((k) => v[i * 4 + k]);
    const sum = w.reduce((a, b) => a + b, 0) || 1;
    const q = w.map((x) => Math.round((x / sum) * 255));
    // Weights must still add up to exactly one.
    const largest = q.indexOf(Math.max(...q));
    q[largest] += 255 - q.reduce((a, b) => a + b, 0);
    q.forEach((x, k) => data.writeUInt8(x, i * 4 + k));
  }
  return addAccessor({ data, stride: 4, componentType: 5121, type: "VEC4", count });
}

const done = new Map();
const once = (index, convert) => {
  if (!done.has(index)) done.set(index, convert(index));
  return done.get(index);
};
for (const mesh of gltf.meshes) {
  for (const primitive of mesh.primitives) {
    if (primitive.targets) throw new Error(`Mesh ${mesh.name} has morph targets`);
    const a = primitive.attributes;
    for (const name of Object.keys(a)) if (name.startsWith("COLOR_")) delete a[name];
    if (a.NORMAL !== undefined) a.NORMAL = once(a.NORMAL, quantizeNormals);
    if (a.TEXCOORD_0 !== undefined) a.TEXCOORD_0 = once(a.TEXCOORD_0, quantizeUvs);
    if (a.WEIGHTS_0 !== undefined) a.WEIGHTS_0 = once(a.WEIGHTS_0, quantizeWeights);
  }
}

// Keep only the accessors and buffer views something still uses, and rebuild the binary.
const usedAccessors = new Set();
for (const mesh of gltf.meshes) {
  for (const p of mesh.primitives) {
    Object.values(p.attributes).forEach((i) => usedAccessors.add(i));
    if (p.indices !== undefined) usedAccessors.add(p.indices);
  }
}
for (const skin of gltf.skins ?? []) if (skin.inverseBindMatrices !== undefined) usedAccessors.add(skin.inverseBindMatrices);
for (const anim of gltf.animations ?? []) for (const s of anim.samplers) usedAccessors.add(s.input).add(s.output);

const accessorMap = new Map();
const accessors = [];
[...usedAccessors].sort((a, b) => a - b).forEach((old) => {
  accessorMap.set(old, accessors.length);
  accessors.push(gltf.accessors[old]);
});

const usedViews = new Set(accessors.map((a) => a.bufferView));
for (const image of gltf.images ?? []) if (image.bufferView !== undefined) usedViews.add(image.bufferView);
const viewMap = new Map();
const views = [];
const chunks = [];
let offset = 0;
[...usedViews].sort((a, b) => a - b).forEach((old) => {
  const view = gltf.bufferViews[old];
  const bytes = view.data ?? bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
  delete view.data;
  const pad = (4 - (offset % 4)) % 4;
  if (pad) chunks.push(Buffer.alloc(pad));
  offset += pad;
  view.byteOffset = offset;
  chunks.push(bytes);
  offset += bytes.length;
  viewMap.set(old, views.length);
  views.push(view);
});

for (const a of accessors) a.bufferView = viewMap.get(a.bufferView);
for (const image of gltf.images ?? []) if (image.bufferView !== undefined) image.bufferView = viewMap.get(image.bufferView);
for (const mesh of gltf.meshes) {
  for (const p of mesh.primitives) {
    for (const name of Object.keys(p.attributes)) p.attributes[name] = accessorMap.get(p.attributes[name]);
    if (p.indices !== undefined) p.indices = accessorMap.get(p.indices);
  }
}
for (const skin of gltf.skins ?? []) {
  if (skin.inverseBindMatrices !== undefined) skin.inverseBindMatrices = accessorMap.get(skin.inverseBindMatrices);
}
for (const anim of gltf.animations ?? []) {
  for (const s of anim.samplers) {
    s.input = accessorMap.get(s.input);
    s.output = accessorMap.get(s.output);
  }
}
gltf.accessors = accessors;
gltf.bufferViews = views;

const binOut = Buffer.concat(chunks);
const binPadded = Buffer.concat([binOut, Buffer.alloc((4 - (binOut.length % 4)) % 4)]);
gltf.buffers = [{ byteLength: binPadded.length }];
for (const list of ["extensionsUsed", "extensionsRequired"]) {
  gltf[list] = [...new Set([...(gltf[list] ?? []), "KHR_mesh_quantization"])];
}

let json = Buffer.from(JSON.stringify(gltf), "utf8");
json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 0x20)]);
const header = Buffer.alloc(12);
header.writeUInt32LE(0x46546c67, 0);
header.writeUInt32LE(2, 4);
header.writeUInt32LE(12 + 8 + json.length + 8 + binPadded.length, 8);
const chunkHeader = (length, type) => {
  const h = Buffer.alloc(8);
  h.writeUInt32LE(length, 0);
  h.writeUInt32LE(type, 4);
  return h;
};
const result = Buffer.concat([
  header,
  chunkHeader(json.length, 0x4e4f534a),
  json,
  chunkHeader(binPadded.length, 0x004e4942),
  binPadded,
]);
writeFileSync(output, result);
console.log(`${input}: ${glb.length} → ${result.length} bytes, written to ${output}`);
