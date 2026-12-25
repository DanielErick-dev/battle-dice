import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RedFormat,
  RepeatWrapping,
  UnsignedByteType,
} from "three";
import { seededRandom } from "@/game/domain/core/random";

const SIZE = 256;
/** Puffs across the tile and their share of the height, large to small. */
const OCTAVES = [
  { cells: 5, gain: 0.56 },
  { cells: 11, gain: 0.27 },
  { cells: 23, gain: 0.12 },
  { cells: 47, gain: 0.05 },
] as const;

/** Round heads packed against each other, 0 to 1, wrapping at the edges: the relief of a bank of cumulus. */
export function cloudHeights(size = SIZE): Float32Array {
  const random = seededRandom(431);
  const heights = new Float32Array(size * size);
  for (const { cells, gain } of OCTAVES) {
    const heads = Array.from({ length: cells * cells }, () => [random(), random(), 0.55 + random() * 0.45] as const);
    for (let row = 0; row < size; row++) {
      for (let column = 0; column < size; column++) {
        const [u, v] = [(column / size) * cells, (row / size) * cells];
        const [cu, cv] = [Math.floor(u), Math.floor(v)];
        let top = 0;
        for (let near = 0; near < 9; near++) {
          const [cx, cy] = [cu + (near % 3) - 1, cv + Math.floor(near / 3) - 1];
          const [hx, hy, tall] = heads[((cy + cells) % cells) * cells + ((cx + cells) % cells)]!;
          const apart = ((cx + hx - u) ** 2 + (cy + hy - v) ** 2) / 1.1;
          top = Math.max(top, tall * Math.sqrt(Math.max(0, 1 - apart)));
        }
        heights[row * size + column]! += top * gain;
      }
    }
  }
  return heights;
}

let relief: DataTexture | null = null;

/** Made once, on first use, and kept: every match draws the same sea of clouds. */
export function cloudRelief(): DataTexture {
  if (relief) return relief;
  relief = new DataTexture(
    Uint8Array.from(cloudHeights(), (height) => Math.min(255, Math.round(height * 255))),
    SIZE,
    SIZE,
    RedFormat,
    UnsignedByteType,
  );
  relief.wrapS = relief.wrapT = RepeatWrapping;
  relief.magFilter = LinearFilter;
  relief.minFilter = LinearMipmapLinearFilter;
  relief.generateMipmaps = true;
  relief.anisotropy = 4;
  relief.needsUpdate = true;
  return relief;
}
