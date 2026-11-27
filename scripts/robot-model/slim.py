"""Save a small copy of ROBOTZ.blend: robots + rig only, 1K textures."""
import sys
import bpy

out = sys.argv[sys.argv.index("--") + 1]

keep_cols = {"Head", "Body", "Arm", "Bot_Master", "Deformer"}
for ob in list(bpy.data.objects):
    cols = {c.name for c in ob.users_collection}
    if not cols & keep_cols:
        bpy.data.objects.remove(ob, do_unlink=True)
for col in list(bpy.data.collections):
    if col.name not in keep_cols:
        bpy.data.collections.remove(col)

for img in list(bpy.data.images):
    if not img.name.startswith("mat_bot") or "Height" in img.name:
        bpy.data.images.remove(img)

bpy.data.orphans_purge(do_recursive=True)

for img in list(bpy.data.images):
    if img.size[0] > 1024:
        img.scale(1024, 1024)
        img.pack()
        img.buffers_free()
        print("scaled", img.name, flush=True)

bpy.data.orphans_purge(do_recursive=True)
bpy.ops.wm.save_as_mainfile(filepath=out, compress=True)
print("SAVED", out, flush=True)
