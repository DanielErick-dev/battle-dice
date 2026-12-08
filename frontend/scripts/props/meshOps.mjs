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
  return (document) => {
    for (const mesh of document.getRoot().listMeshes()) {
      for (const primitive of mesh.listPrimitives()) {
        const positions = primitive.getAttribute("POSITION");
        const indices = primitive.getIndices();
        const [min, max] = [positions.getMin([]), positions.getMax([])];
        const cut = min[2] + (max[2] - min[2]) * share;
        const point = [0, 0, 0];
        const kept = [];
        const all = indices.getArray();
        for (let index = 0; index < all.length; index += 3) {
          let z = 0;
          for (let corner = 0; corner < 3; corner++) z += positions.getElement(all[index + corner], point)[2] / 3;
          if (z >= cut) kept.push(all[index], all[index + 1], all[index + 2]);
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
