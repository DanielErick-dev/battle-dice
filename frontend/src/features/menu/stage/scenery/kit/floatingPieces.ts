import { BufferAttribute, BufferGeometry, Vector3 } from "three";

/** Corners closer than this (in the geometry's units) count as one when telling which triangles touch. */
const WELD = 1e-3;

export interface FloatingPiece {
  /** The piece alone, moved so `centre` is its origin. */
  geometry: BufferGeometry;
  centre: Vector3;
}

/**
 * Splits off the loose pieces of a model that float apart from the rest (Meshy bakes a scene into one mesh):
 * each set of touching triangles whose lowest corner is above `above` and that has at least `minTriangles`.
 */
export function splitFloating(
  source: BufferGeometry,
  { above, minTriangles }: { above: number; minTriangles: number },
): { rest: BufferGeometry; pieces: FloatingPiece[] } {
  const position = source.getAttribute("position");
  const count = position.count;
  const index = source.getIndex();
  const corners = index ? Array.from(index.array) : Array.from({ length: count }, (_, corner) => corner);

  // Same place, same vertex: UV seams split one corner into several, which would cut a piece into slivers.
  const welded = new Int32Array(count);
  const seen = new Map<string, number>();
  for (let vertex = 0; vertex < count; vertex++) {
    const key = `${Math.round(position.getX(vertex) / WELD)},${Math.round(position.getY(vertex) / WELD)},${Math.round(position.getZ(vertex) / WELD)}`;
    const first = seen.get(key);
    if (first === undefined) seen.set(key, vertex);
    welded[vertex] = first ?? vertex;
  }
  const parent = Int32Array.from({ length: count }, (_, vertex) => vertex);
  const find = (vertex: number) => {
    let root = vertex;
    while (parent[root] !== root) root = parent[root]!;
    while (parent[vertex] !== root) [vertex, parent[vertex]] = [parent[vertex]!, root];
    return root;
  };
  for (let corner = 0; corner < corners.length; corner += 3) {
    const a = find(welded[corners[corner]!]!);
    parent[find(welded[corners[corner + 1]!]!)] = a;
    parent[find(welded[corners[corner + 2]!]!)] = a;
  }

  const groups = new Map<number, { triangles: number[]; lowest: number }>();
  for (let corner = 0; corner < corners.length; corner += 3) {
    const root = find(welded[corners[corner]!]!);
    const group = groups.get(root) ?? { triangles: [], lowest: Infinity };
    group.triangles.push(corner);
    for (let k = 0; k < 3; k++) group.lowest = Math.min(group.lowest, position.getY(corners[corner + k]!));
    groups.set(root, group);
  }

  const rest: number[] = [];
  const pieces: FloatingPiece[] = [];
  for (const { triangles, lowest } of groups.values()) {
    if (lowest <= above || triangles.length < minTriangles) {
      for (const corner of triangles) rest.push(corners[corner]!, corners[corner + 1]!, corners[corner + 2]!);
      continue;
    }
    pieces.push(pieceOf(source, corners, triangles));
  }
  const kept = source.clone();
  kept.setIndex(rest);
  return { rest: kept, pieces };
}

/** The triangles as a geometry of their own, centred on their bounding box's middle. */
function pieceOf(source: BufferGeometry, corners: readonly number[], triangles: readonly number[]): FloatingPiece {
  const remap = new Map<number, number>();
  const order: number[] = [];
  const indices: number[] = [];
  for (const corner of triangles) {
    for (let k = 0; k < 3; k++) {
      const vertex = corners[corner + k]!;
      let mapped = remap.get(vertex);
      if (mapped === undefined) {
        mapped = order.length;
        remap.set(vertex, mapped);
        order.push(vertex);
      }
      indices.push(mapped);
    }
  }
  const geometry = new BufferGeometry();
  for (const [name, attribute] of Object.entries(source.attributes)) {
    const size = attribute.itemSize;
    const values = new Float32Array(order.length * size);
    order.forEach((vertex, at) => {
      for (let k = 0; k < size; k++) values[at * size + k] = attribute.getComponent(vertex, k);
    });
    geometry.setAttribute(name, new BufferAttribute(values, size));
  }
  geometry.setIndex(indices);
  geometry.computeBoundingBox();
  const centre = geometry.boundingBox!.getCenter(new Vector3());
  geometry.translate(-centre.x, -centre.y, -centre.z);
  return { geometry, centre };
}
