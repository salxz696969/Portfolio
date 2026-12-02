# Robot model

The tour robot is the free **Robotz** pack by ThreeDee on Fab
(https://www.fab.com/listings/ed13427d-c7a8-4676-ad09-557a784b2b21), under the
Fab Standard License. The site serves the converted model at
`public/models/robot.glb`, but the file is **not in git**: the repo is public and
the licence doesn't allow giving the asset away on its own. Without the file the
tour falls back to the built-in robot (`src/scene/Robot.ts`).

## Getting it onto the live site

The server builds from the public repo, so it gets the model separately.

**VPS (now):** the file sits at
`/opt/saovisal-portfolio/private-assets/models/robot.glb`, and `deploy.sh` copies
`private-assets/` into `public/` before every build (its smoke test then checks
`/models/robot.glb` is served). After changing the model, upload it and redeploy:

```powershell
scp public/models/robot.glb <vps>:/opt/saovisal-portfolio/private-assets/models/robot.glb
ssh <vps> /opt/saovisal-portfolio/deploy.sh <full sha of the live commit>
```

**Moving to Vercel (or any host that builds from GitHub):** the build there never
sees `private-assets/`, so host the file at its own URL instead:

1. Upload `robot.glb` to file storage with a public URL, e.g. a Cloudflare R2
   bucket on a custom domain or Vercel Blob.
2. Allow the site to fetch it: a CORS rule on the bucket permitting `GET` from
   `https://saovisal.me` (Vercel Blob URLs already allow it).
3. Set `NEXT_PUBLIC_ROBOT_MODEL_URL` to that URL in the hosting project's build
   environment and redeploy. Next.js embeds the URL in the client bundle. Keep
   storage credentials in the hosting account.

Without the model the tour still works, with the built-in robot.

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
```

`export_bot.py` finds the head's dark screen, gives it a `face_screen` material
with 4:3 planar UVs (the FaceScreen canvas is drawn there), removes the eye and
mouth stickers, and exports the rig's deform bones with the pose clip. The clip
holds the pack's 20 poses, one per frame at 24 fps; `src/scene/ModelRobot.ts`
uses frames 10/11 (idle), 7 (present), 1/2 (wave) and 16 (seated).
