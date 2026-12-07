import { createContext } from "react";
import { DataTexture, RedFormat, UnsignedByteType } from "three";

/** Which tiles' walkway slabs are drawn on their own (raised or lit) and so left out of the merged road. */
export interface SlabMask {
  texture: DataTexture;
  /** The mask's width: tile ids run from 0 to size - 1. */
  size: number;
  set(tile: number, apart: boolean): void;
}

export function createSlabMask(size: number): SlabMask {
  const data = new Uint8Array(size);
  const texture = new DataTexture(data, size, 1, RedFormat, UnsignedByteType);
  texture.needsUpdate = true;
  return {
    texture,
    size,
    set(tile, apart) {
      const value = apart ? 255 : 0;
      if (tile < 0 || tile >= size || data[tile] === value) return;
      data[tile] = value;
      texture.needsUpdate = true;
    },
  };
}

/** Set on the island, where every walkway slab is also drawn in one merged mesh (see PathSlabs). */
export const SlabMaskContext = createContext<SlabMask | null>(null);
