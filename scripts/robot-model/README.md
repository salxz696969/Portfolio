# Robot model

The tour robot is the free **Robotz** pack by ThreeDee on Fab
(https://www.fab.com/listings/ed13427d-c7a8-4676-ad09-557a784b2b21), under the
Fab Standard License. The site serves the converted model at
`public/models/robot.glb`, but the file is **not in git**: the repo is public and
the licence doesn't allow giving the asset away on its own. Without the file the
tour falls back to the built-in robot (`src/scene/Robot.ts`).

## Getting it onto the live site

Vercel builds from the public repo, so `fetch-model.mjs` downloads the model from
the project's Vercel Blob store into `public/models/` before every build, and the
site serves it from its own domain, compressed. If the download fails, the build
fails and the live site stays as it is. After changing the model, upload it under a
new name, point `ROBOT_MODEL_URL` at it (Production and Preview) and redeploy:

```powershell
vercel blob put public/models/robot.glb --access public --pathname portfolio/robot-<version>.glb --content-type model/gltf-binary
vercel env add ROBOT_MODEL_URL --environment production --environment preview --value <the new URL> --no-sensitive --force
```

Only upload a compressed model once code that loads it (`MeshoptDecoder` in
`ModelRobot.ts`) is live.

## Rebuilding `public/models/robot.glb`

Needs Blender 5.3 (`winget install BlenderFoundation.Blender`) and
`robotz_source_files.zip` from the Fab listing (it holds `ROBOTZ.blend`).

```powershell
# 1. Slim copy: robots + rig only, 1K textures. The full file has 4K textures and
#    once froze the laptop; run-guarded.ps1 kills Blender if free RAM drops below 1.5 GB.
./scripts/robot-model/run-guarded.ps1 -Blend ROBOTZ.blend -Script scripts/robot-model/slim.py `
  -ScriptArgs ROBOTZ_web.blend -Log slim.log

# 2. Export the TV robot (head, body and arms all from style 3; "H4 · B4 · A4" in the
#    Robot Lab's 1-based numbering), the face filling its screen.
./scripts/robot-model/run-guarded.ps1 -Blend ROBOTZ_web.blend -Script scripts/robot-model/export_bot.py `
  -ScriptArgs 3,public/models/robot.glb -Log export.log
# Mix parts with "<head> <body> <arms> <out.glb> [cover|contain]", e.g. 1,1,2,...,contain for the Fab cover robot.

# 3. Compress it for phones: drops the unused vertex colours and packs the geometry
#    with meshopt (2.0 MB → 0.38 MB). ModelRobot.ts loads it with three's MeshoptDecoder.
node scripts/robot-model/compress-glb.mjs public/models/robot.glb
```

`export_bot.py` finds the head's dark screen, gives it a `face_screen` material
with 4:3 planar UVs (the FaceScreen canvas is drawn there), removes the eye and
mouth stickers, and exports the rig's deform bones with the pose clip. The clip
holds the pack's 20 poses, one per frame at 24 fps; `src/scene/ModelRobot.ts`
uses frames 10/11 (idle), 7 (present), 1/2 (wave) and 16 (seated).
