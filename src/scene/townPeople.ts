import { AnimationMixer, Bone, Group, Quaternion, SkinnedMesh, Vector3, type Object3D } from "three";
import { clamp } from "./math";
import type { Kit } from "./landmarks";

type Side = "L" | "R";
type Model = "man" | "woman";

const shoulder = new Vector3();
const elbow = new Vector3();
const wrist = new Vector3();
const target = new Vector3();
const axis = new Vector3();
const bend = new Vector3();
const from = new Vector3();
const to = new Vector3();
const rotation = new Quaternion();
const correction = new Quaternion();

/** A slow gesture with a pause at its peak and some time at rest between repeats. */
export function gesture(time: number, period: number, hold = 0.6) {
  const t = time % period;
  const rise = clamp(t / 0.65);
  const fall = clamp((1.3 + hold - t) / 0.65);
  const amount = rise * fall;
  return amount * amount * (3 - 2 * amount);
}

/** Turns a joint's local +Y (the axis of these bones) toward a world-space point. */
function aim(bone: Object3D, point: Vector3, origin: Vector3) {
  bone.parent!.getWorldQuaternion(rotation).invert();
  from.set(0, 1, 0).applyQuaternion(bone.quaternion);
  to.subVectors(point, origin).normalize().applyQuaternion(rotation);
  bone.quaternion.premultiply(correction.setFromUnitVectors(from, to));
}

export function townActor(kit: Kit, model: Model, action: "idle" | "sitting" | "walk" = "idle", size = 0.4) {
  const asset = kit.models?.actor(`actor-${model}`, action);
  if (!asset) return undefined;
  const { rig, clip } = asset;
  const group = new Group();
  rig.scale.setScalar(size);
  group.add(rig);
  const joints = new Map<string, Object3D>();
  rig.traverse((node) => {
    if (node instanceof Bone) joints.set(node.userData.name as string, node);
    if (node instanceof SkinnedMesh) {
      node.material = kit.convert(Array.isArray(node.material) ? node.material[0]! : node.material);
      // A rest-pose bounding sphere is unreliable for a skinned mesh.
      node.frustumCulled = false;
    }
  });

  const mixer = new AnimationMixer(rig);
  mixer.clipAction(clip).play();
  const animatedJoints = action === "walk" ? [] : ["Head", "UpperArm.L", "UpperArm.R", "LowerArm.L", "LowerArm.R"]
    .map((name) => joints.get(name))
    .flatMap((joint) => joint ? [{ joint, rotation: joint.quaternion.clone() }] : []);
  const sample = (time: number) => {
    // The mixer skips writing unchanged tracks, so remove our previous gestures first.
    for (const { joint, rotation } of animatedJoints) joint.quaternion.copy(rotation);
    // The middle of the sitting clip has feet planted and stays seated.
    mixer.setTime(action === "sitting" ? 2 + time % 3 : time % clip.duration);
    for (const { joint, rotation } of animatedJoints) rotation.copy(joint.quaternion);
  };
  sample(0);

  /** Bends an arm towards a target in the actor's local coordinates. */
  const reach = (side: Side, x: number, y: number, z: number, weight = 1) => {
    if (weight <= 0) return;
    const upper = joints.get(`UpperArm.${side}`);
    const lower = joints.get(`LowerArm.${side}`);
    const hand = joints.get(`Palm.${side}`);
    if (!upper || !lower || !hand) return;

    upper.getWorldPosition(shoulder);
    lower.getWorldPosition(elbow);
    hand.getWorldPosition(wrist);
    target.copy(wrist).lerp(group.localToWorld(axis.set(x, y, z)), weight);
    const upperLength = shoulder.distanceTo(elbow);
    const lowerLength = elbow.distanceTo(wrist);
    axis.subVectors(target, shoulder);
    if (axis.lengthSq() < 1e-8) return;
    const distance = clamp(axis.length(), Math.abs(upperLength - lowerLength) + 0.001, upperLength + lowerLength - 0.001);
    axis.normalize();
    target.copy(shoulder).addScaledVector(axis, distance);

    // Keep the elbow out and down so it bends clear of the torso.
    bend.set(side === "R" ? -1 : 1, -0.8, -0.15).transformDirection(group.matrixWorld);
    bend.addScaledVector(axis, -bend.dot(axis)).normalize();
    const along = (upperLength ** 2 - lowerLength ** 2 + distance ** 2) / (2 * distance);
    elbow.copy(shoulder).addScaledVector(axis, along).addScaledVector(bend, Math.sqrt(Math.max(0, upperLength ** 2 - along ** 2)));
    aim(upper, elbow, shoulder);
    aim(lower, target, elbow);
  };

  return {
    group,
    sample,
    reach,
    head(tilt: number, turn: number) {
      const head = joints.get("Head");
      head?.rotateX(tilt);
      head?.rotateY(turn);
    },
    hold(prop: Object3D, side: Side) {
      // Props stay upright in the scene as the hand moves.
      const hand = joints.get(`Palm.${side}`);
      if (hand) group.worldToLocal(hand.getWorldPosition(prop.position));
    },
    // The grounded foot travels about 4.5 source units over one full walk cycle.
    stride: 4.5 * size,
    cycle: clip.duration,
  };
}
