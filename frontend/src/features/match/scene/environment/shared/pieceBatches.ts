import { BatchedMesh, Object3D, type BufferGeometry, type Material } from "three";
import { bakedParts } from "./bakedPiece";
import type { KitItem } from "./kits";

interface Batch {
  material: Material;
  /** Each kind of part once, with every spot its piece stands at. */
  parts: { geometry: BufferGeometry; items: readonly KitItem[] }[];
}

/** One batched mesh per material: a whole town in a few draws, each copy still culled on its own. */
export function batchPieces(root: Object3D, items: readonly KitItem[]): BatchedMesh[] {
  const byPiece = new Map<string, KitItem[]>();
  for (const item of items) {
    const list = byPiece.get(item.piece);
    if (list) list.push(item);
    else byPiece.set(item.piece, [item]);
  }
  const batches = new Map<string, Batch>();
  for (const [piece, placed] of byPiece) {
    for (const { geometry, material } of bakedParts(root.getObjectByName(piece))) {
      // A batch can only hold geometries laid out alike.
      const layout = `${Object.keys(geometry.attributes).sort().join()}|${geometry.index !== null}`;
      const key = `${material.uuid}|${layout}`;
      const batch = batches.get(key) ?? { material, parts: [] };
      batches.set(key, batch);
      batch.parts.push({ geometry, items: placed });
    }
  }
  return [...batches.values()].map(batchedMesh);
}

function batchedMesh({ material, parts }: Batch): BatchedMesh {
  const sum = (count: (part: Batch["parts"][number]) => number) =>
    parts.reduce((total, part) => total + count(part), 0);
  const corners = ({ geometry }: Batch["parts"][number]) =>
    geometry.index?.count ?? geometry.getAttribute("position").count;
  const mesh = new BatchedMesh(
    sum(({ items }) => items.length),
    sum(({ geometry }) => geometry.getAttribute("position").count),
    sum(({ geometry }) => geometry.index?.count ?? 0),
    material,
  );
  const place = new Object3D();
  for (const { geometry, items } of parts) {
    const kind = mesh.addGeometry(geometry);
    for (const { x, y, z, turn, scale } of items) {
      place.position.set(x, y, z);
      place.rotation.set(0, turn, 0);
      place.scale.setScalar(scale);
      place.updateMatrix();
      mesh.setMatrixAt(mesh.addInstance(kind), place.matrix);
    }
    geometry.dispose();
  }
  // For the F9 meter, which can't tell how often each geometry is drawn.
  mesh.userData.corners = sum((part) => corners(part) * part.items.length);
  mesh.computeBoundingSphere();
  return mesh;
}
