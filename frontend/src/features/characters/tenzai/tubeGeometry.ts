import { BufferAttribute, BufferGeometry, DynamicDrawUsage } from "three";
import { tubeInto, type Chain } from "./stream";

export const SIDES = 14;

/** An empty tube for a chain of `nodes` points, uv.x along it and uv.y round it (filled by `wrap`). */
export function tubeGeometry(nodes: number): BufferGeometry {
  const ring = SIDES + 1;
  const uv = new Float32Array(nodes * ring * 2);
  const index: number[] = [];
  for (let i = 0; i < nodes; i++)
    for (let j = 0; j < ring; j++) {
      uv.set([i / (nodes - 1), j / SIDES], (i * ring + j) * 2);
      if (i === nodes - 1 || j === SIDES) continue;
      const at = i * ring + j;
      index.push(at, at + 1, at + ring, at + 1, at + ring + 1, at + ring);
    }
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    "position",
    new BufferAttribute(new Float32Array(nodes * ring * 3), 3).setUsage(DynamicDrawUsage),
  );
  geometry.setAttribute(
    "normal",
    new BufferAttribute(new Float32Array(nodes * ring * 3), 3).setUsage(DynamicDrawUsage),
  );
  geometry.setAttribute("uv", new BufferAttribute(uv, 2));
  geometry.setIndex(index);
  return geometry;
}

/** Lays the tube along the chain. */
export function wrap(geometry: BufferGeometry, chain: Chain, radiusAt: (along: number) => number): void {
  const { position, normal } = geometry.attributes as Record<"position" | "normal", BufferAttribute>;
  tubeInto(chain, SIDES, radiusAt, position.array as Float32Array, normal.array as Float32Array);
  position.needsUpdate = true;
  normal.needsUpdate = true;
}
