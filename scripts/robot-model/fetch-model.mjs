// Puts the licensed robot model into public/ before a Vercel build. It isn't in
// git, so the build downloads it from ROBOT_MODEL_URL and the site serves it from
// its own domain. A failed download fails the build, and the live site stays as it is.
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";

const target = new URL("../../public/models/robot.glb", import.meta.url);

if (existsSync(target)) {
  console.log("The robot model is already in public/models/.");
} else {
  const source = process.env.ROBOT_MODEL_URL?.trim();
  if (!source) throw new Error("ROBOT_MODEL_URL is not set: the site would lose its robot.");

  const response = await fetch(source, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`The robot model download failed: HTTP ${response.status}.`);

  const model = Buffer.from(await response.arrayBuffer());
  // A binary glTF starts with "glTF", its version and its own length in bytes.
  if (model.toString("latin1", 0, 4) !== "glTF" || model.readUInt32LE(8) !== model.length) {
    throw new Error("The downloaded robot model is not a complete .glb file.");
  }

  await mkdir(new URL(".", target), { recursive: true });
  await writeFile(target, model);
  console.log(`Downloaded the robot model (${Math.round(model.length / 1024)} KB).`);
}
