// Cuts a figure down to a vertex budget without touching its face, where the least slip of the paint shows.
import { compactPrimitive } from "@gltf-transform/functions";
import { MeshoptSimplifier } from "meshoptimizer";

/** Mostly the head bone's, and no further back than this share of the figure's height from its foremost point. */
const HEAD_WEIGHT = 0.6;
const FACE_DEPTH = 0.058;
/** How far the rest may stray, as a share of the figure's size. */
const ERROR = 0.05;

/** 1 for each vertex of the face (they all face +z). */
export function faceOf(primitive, joints) {
  const position = primitive.getAttribute("POSITION");
  const [bones, weights] = [primitive.getAttribute("JOINTS_0"), primitive.getAttribute("WEIGHTS_0")];
  const head = joints.findIndex((joint) => /(^|:)Head$/.test(joint.getName()));
  const face = new Uint8Array(position.getCount());
  const [at, bone, weight] = [[], [], []];
  let [front, low, high] = [-Infinity, Infinity, -Infinity];
  const heads = [];
  for (let index = 0; index < face.length; index++) {
    position.getElement(index, at);
    [low, high] = [Math.min(low, at[1]), Math.max(high, at[1])];
    bones.getElement(index, bone);
    weights.getElement(index, weight);
    if (!bone.some((joint, slot) => joint === head && weight[slot] > HEAD_WEIGHT)) continue;
    heads.push([index, at[2]]);
    front = Math.max(front, at[2]);
  }
  for (const [index, depth] of heads) if (depth > front - FACE_DEPTH * (high - low)) face[index] = 1;
  return face;
}

/** Simplifies every mesh towards `vertices` in all, keeping each face whole. */
export function simplifyKeepingFace(vertices) {
  return (document) => {
    const root = document.getRoot();
    const primitives = root.listMeshes().flatMap((mesh) => mesh.listPrimitives());
    const all = primitives.reduce((sum, primitive) => sum + primitive.getAttribute("POSITION").getCount(), 0);
    const joints = root.listSkins()[0].listJoints();
    for (const primitive of primitives) {
      const indices = new Uint32Array(primitive.getIndices().getArray());
      const positions = new Float32Array(primitive.getAttribute("POSITION").getArray());
      const normals = new Float32Array(primitive.getAttribute("NORMAL").getArray());
      const target = Math.floor((indices.length * Math.min(1, vertices / all)) / 3) * 3;
      // The normals weigh nothing: only this call takes locked vertices.
      const [kept] = MeshoptSimplifier.simplifyWithAttributes(
        indices,
        positions,
        3,
        normals,
        3,
        [0, 0, 0],
        faceOf(primitive, joints),
        target,
        ERROR,
      );
      primitive.getIndices().setArray(kept);
      compactPrimitive(primitive);
    }
  };
}
