"""Export one Robotz robot as a GLB: its head's dark screen becomes a
'face_screen' surface with planar 4:3 UVs (cover fit), the eye/mouth decals are
removed, and the rig's pose action is kept.  Args: <bot index> <out.glb>"""
import sys
import bpy
import bmesh
import numpy as np
from mathutils import Vector

args = sys.argv[sys.argv.index("--") + 1:]
# Either "<i> <out.glb>" or "<head> <body> <arm> <out.glb> [contain]".
if len(args) >= 4:
    hi_, bi_, ai_, out = int(args[0]), int(args[1]), int(args[2]), args[3]
    fit = args[4] if len(args) > 4 else "cover"
else:
    hi_ = bi_ = ai_ = int(args[0])
    out, fit = args[1], "cover"
i = hi_
scene = bpy.context.scene
scene.frame_set(1)
rig = bpy.data.objects["rig_bot"]
parts = [f"geo_head_bot_{hi_}", f"geo_body_bot_{bi_}", f"geo_arm_bot_{ai_}"]

# Drop the other robots so nothing else is evaluated or exported.
for ob in list(bpy.data.objects):
    if ob.type == "MESH" and ob.name.startswith("geo_") and ob.name not in parts and "deformer" not in ob.name:
        bpy.data.objects.remove(ob, do_unlink=True)
bpy.data.orphans_purge(do_recursive=True)

# ── Screen ──
ob = bpy.data.objects[parts[0]]
me, mw = ob.data, ob.matrix_world
decal_slots = {k for k, m in enumerate(me.materials) if m and ("eye" in m.name or "mouth" in m.name)}
img = next(n.image for n in me.materials[0].node_tree.nodes if n.type == "TEX_IMAGE" and n.image and "BaseColor" in n.image.name)
w, h = img.size
px = np.empty(w * h * 4, np.float32)
img.pixels.foreach_get(px)
px = px.reshape(h, w, 4)

bm = bmesh.new()
bm.from_mesh(me)
uvl = bm.loops.layers.uv.active
decals = [f for f in bm.faces if f.material_index in decal_slots]
dw = [mw @ v.co for f in decals for v in f.verts]
dlo = Vector((min(p.x for p in dw), 0, min(p.z for p in dw)))
dhi = Vector((max(p.x for p in dw), 0, max(p.z for p in dw)))
dc, ds = (dlo + dhi) / 2, dhi - dlo


def is_dark_front(f):
    if f.material_index != 0:
        return False
    if (mw.to_3x3() @ f.normal).normalized().y > -0.2:
        return False
    c = mw @ f.calc_center_median()
    if abs(c.x - dc.x) > ds.x * 0.95 + 0.04 or abs(c.z - dc.z) > ds.z * 0.95 + 0.05:
        return False
    u = sum(l[uvl].uv.x for l in f.loops) / len(f.loops)
    v = sum(l[uvl].uv.y for l in f.loops) / len(f.loops)
    r, g, b, _ = px[min(h - 1, max(0, int(v * h))), min(w - 1, max(0, int(u * w)))]
    return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.2


# Connected patches of dark, front-facing faces; the screen is the frontmost sizeable one.
cand = {f for f in bm.faces if is_dark_front(f)}
patches, seen = [], set()
for f in cand:
    if f in seen:
        continue
    stack, patch = [f], []
    seen.add(f)
    while stack:
        g = stack.pop()
        patch.append(g)
        for e in g.edges:
            for n in e.link_faces:
                if n in cand and n not in seen:
                    seen.add(n)
                    stack.append(n)
    patches.append(patch)
patches = [p for p in patches if len(p) >= 8]
mean_y = lambda p: sum((mw @ f.calc_center_median()).y for f in p) / len(p)
print(f"BOT {i}: patches {[(len(p), round(mean_y(p), 3)) for p in patches]}", flush=True)
screen = min(patches, key=mean_y) if patches else []
print(f"BOT {i}: decals={len(decals)} screen faces={len(screen)}", flush=True)
if screen:
    sw = [mw @ v.co for f in screen for v in f.verts]
    lo = Vector((min(p.x for p in sw), 0, min(p.z for p in sw)))
    hi = Vector((max(p.x for p in sw), 0, max(p.z for p in sw)))
    c, W, H = (lo + hi) / 2, hi.x - lo.x, hi.z - lo.z
    # cover: the 4:3 face fills the screen (edges cropped); contain: it fits inside.
    s = min(W / 4, H / 3) if fit == "contain" else max(W / 4, H / 3)
    mat = bpy.data.materials.new("face_screen")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (0.01, 0.02, 0.05, 1)
    me.materials.append(mat)
    slot = len(me.materials) - 1
    for f in screen:
        f.material_index = slot
        for l in f.loops:
            p = mw @ l.vert.co
            l[uvl].uv = ((p.x - c.x) / (4 * s) + 0.5, (p.z - c.z) / (3 * s) + 0.5)
    bmesh.ops.delete(bm, geom=decals, context="FACES")
    print(f"BOT {i}: screen {W:.3f} x {H:.3f} at ({c.x:.3f}, {c.z:.3f})", flush=True)
bm.to_mesh(me)
bm.free()
del px

# One subdivision level on small meshes only.
for name in parts:
    o = bpy.data.objects[name]
    for m in o.modifiers:
        if m.type == "SUBSURF":
            m.levels = 1 if len(o.data.polygons) < 3000 else 0

# ── Export ──
keep = {rig.name, *parts}
for o in bpy.data.objects:
    vis = o.name in keep
    o.hide_viewport = not vis
    if o.name in bpy.context.view_layer.objects:
        o.hide_set(not vis)
for col in bpy.data.collections:
    if col.name in {"Head", "Body", "Arm", "Bot_Master"}:
        col.hide_viewport = False
bpy.context.view_layer.update()
bpy.ops.export_scene.gltf(
    filepath=out,
    export_format="GLB",
    use_visible=True,
    export_apply=True,
    export_def_bones=True,
    export_animations=True,
    export_animation_mode="ACTIVE_ACTIONS",
    export_force_sampling=True,
    export_frame_range=True,
    export_image_format="WEBP",
    export_cameras=False,
    export_lights=False,
)
print("EXPORTED", out, flush=True)
