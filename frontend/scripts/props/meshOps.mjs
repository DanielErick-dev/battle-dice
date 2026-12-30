// Mesh fixes for static props, as glTF-Transform document transforms.
import { compactPrimitive } from "@gltf-transform/functions";
import { MeshoptSimplifier } from "meshoptimizer";

/** Meshy's auto-rig on a scenery piece is of no use to a static prop: its bones and weights go. */
export function dropSkins(document) {
  const root = document.getRoot();
  for (const node of root.listNodes()) node.setSkin(null);
  for (const skin of root.listSkins()) skin.dispose();
  for (const mesh of root.listMeshes()) {
    for (const primitive of mesh.listPrimitives()) {
      for (const semantic of primitive.listSemantics()) {
        if (semantic.startsWith("JOINTS_") || semantic.startsWith("WEIGHTS_")) primitive.setAttribute(semantic, null);
      }
    }
  }
}

/** Drops the triangles in the back `share` of the model's depth (lowest z), by their centres. */
export function cropBehind(share) {
  return keepWhere((positions) => {
    const [min, max] = [positions.getMin([]), positions.getMax([])];
    const cut = min[2] + (max[2] - min[2]) * share;
    return ([, , z]) => z >= cut;
  });
}

/** Keeps the triangles whose centres pass the test `testFor` gives for their mesh's positions. */
export function keepWhere(testFor) {
  return (document) => {
    for (const mesh of document.getRoot().listMeshes()) {
      for (const primitive of mesh.listPrimitives()) {
        const positions = primitive.getAttribute("POSITION");
        const indices = primitive.getIndices();
        const keeps = testFor(positions);
        const point = [0, 0, 0];
        const kept = [];
        const all = indices.getArray();
        for (let index = 0; index < all.length; index += 3) {
          const centre = [0, 0, 0];
          for (let corner = 0; corner < 3; corner++)
            positions.getElement(all[index + corner], point).forEach((value, axis) => (centre[axis] += value / 3));
          if (keeps(centre)) kept.push(all[index], all[index + 1], all[index + 2]);
        }
        indices.setArray(new Uint32Array(kept));
        compactPrimitive(primitive);
      }
    }
  };
}

/**
 * Zero-length normals (collapsed triangles) become NaN in the shader, and the bloom smears
 * one NaN pixel over the whole screen: they point straight up instead.
 */
export function repairNormals() {
  return (document) => {
    for (const mesh of document.getRoot().listMeshes()) {
      for (const primitive of mesh.listPrimitives()) {
        const normals = primitive.getAttribute("NORMAL");
        if (!normals) continue;
        const normal = [0, 0, 0];
        for (let index = 0; index < normals.getCount(); index++) {
          normals.getElement(index, normal);
          const length = Math.hypot(...normal);
          if (Number.isFinite(length) && length > 1e-6) continue;
          normals.setElement(index, [0, 1, 0]);
        }
      }
    }
  };
}

/**
 * Simplifies ignoring UV seams and topology: foliage is thousands of loose leaves, each its own UV island,
 * which the regular simplifier won't merge (a tree stayed at 1.1M vertices).
 */
export function sloppySimplify(ratio, maxError = 0.05) {
  return (document) => {
    for (const mesh of document.getRoot().listMeshes()) {
      for (const primitive of mesh.listPrimitives()) {
        const indices = primitive.getIndices();
        const positions = new Float32Array(primitive.getAttribute("POSITION").getArray());
        const target = Math.floor((indices.getCount() * ratio) / 3) * 3;
        const [kept] = MeshoptSimplifier.simplifySloppy(
          new Uint32Array(indices.getArray()),
          positions,
          3,
          null,
          target,
          maxError,
        );
        indices.setArray(kept);
        compactPrimitive(primitive);
      }
    }
  };
}

/** Which triangles (by the index of their first corner) belong to the piece with the most of them, corners joined by place. */
export function largestPiece(indices, placeOf) {
  const parent = new Map();
  const root = (place) => {
    let at = place;
    while ((parent.get(at) ?? at) !== at) at = parent.get(at);
    parent.set(place, at);
    return at;
  };
  for (let index = 0; index < indices.length; index += 3)
    for (const corner of [1, 2]) parent.set(root(placeOf(indices[index])), root(placeOf(indices[index + corner])));
  const pieces = new Map();
  for (let index = 0; index < indices.length; index += 3) {
    const piece = root(placeOf(indices[index]));
    if (!pieces.has(piece)) pieces.set(piece, []);
    pieces.get(piece).push(index);
  }
  return [...pieces.values()].reduce((most, piece) => (piece.length > most.length ? piece : most), []);
}

/** Drops the crumbs a crop leaves hanging in the air: only the largest piece of each mesh stays. */
export function dropCrumbs() {
  return (document) => {
    for (const mesh of document.getRoot().listMeshes())
      for (const primitive of mesh.listPrimitives()) {
        const positions = primitive.getAttribute("POSITION");
        const indices = primitive.getIndices();
        const all = indices.getArray();
        const place = (vertex) =>
          positions
            .getElement(vertex, [])
            .map((value) => value.toFixed(5))
            .join();
        const kept = largestPiece(all, place).flatMap((index) => [all[index], all[index + 1], all[index + 2]]);
        indices.setArray(new all.constructor(kept));
      }
  };
}
