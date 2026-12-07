import { groundAt, WATER_LEVEL, type IslandShape } from "./terrain";

/** Deepest water the map tells apart (world units): the island's ground drops to 0.9 under the sea, which reads as deep. */
export const SEABED_DEPTH = 1;

export interface Seabed {
  /** Depth under the water surface at each texel, 0 (dry or at the waterline) to 255 (SEABED_DEPTH or more). */
  depths: Uint8Array;
  size: number;
  /** min x, min z, width, depth: the patch of sea it covers (the island's ground). */
  bounds: [number, number, number, number];
}

/** How deep the water lies over the island's ground (beaches, river, shallows), sampled once for the sea's shader. */
export function bakeSeabed(shape: IslandShape, size = 192): Seabed {
  const [width, depth] = [shape.halfWidth * 2.3, shape.halfDepth * 2.3];
  const [minX, minZ] = [-width / 2, shape.centerZ - depth / 2];
  const depths = new Uint8Array(size * size);
  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      const x = minX + ((column + 0.5) / size) * width;
      const z = minZ + ((row + 0.5) / size) * depth;
      const below = WATER_LEVEL - groundAt(shape, x, z).height;
      depths[row * size + column] = Math.round(Math.min(1, Math.max(0, below / SEABED_DEPTH)) * 255);
    }
  }
  return { depths, size, bounds: [minX, minZ, width, depth] };
}
