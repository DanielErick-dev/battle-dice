import type { PropId } from "@/features/characters/core/props";
import { FIRE } from "./layout";

/** A prop set down in the clearing; `size` is its height. */
export interface Placed {
  x: number;
  z: number;
  turn: number;
  size: number;
}

/** The clearing's props, off everyone's spots; the logs lie in front of the fire. */
export const CLEARING: Readonly<Partial<Record<PropId, readonly Placed[]>>> = {
  campfire: [{ ...FIRE, turn: 0, size: 0.55 }],
  islandDriftwood: [
    { x: -1, z: 1.75, turn: 0.45, size: 0.27 },
    { x: 1.1, z: 1.7, turn: -0.6, size: 0.25 },
  ],
  islandRock: [
    { x: 0.5, z: -3.8, turn: 1, size: 0.9 },
    { x: -2.2, z: -5.2, turn: 2, size: 1.4 },
  ],
  islandShrub: [
    { x: 2.3, z: -4.6, turn: 0, size: 0.8 },
    { x: -1, z: -4.4, turn: 1.4, size: 0.7 },
    { x: -5.9, z: -3.4, turn: 2.2, size: 0.8 },
    { x: 6.1, z: -3.2, turn: 0.8, size: 0.7 },
  ],
  islandPine: [
    { x: -8.5, z: -7, turn: 1.7, size: 6 },
    { x: -6.4, z: -5.6, turn: 0, size: 5.4 },
    { x: -4.4, z: -7.4, turn: 1, size: 6.2 },
    { x: -2.2, z: -8.2, turn: 2, size: 5.6 },
    { x: 0.1, z: -9.2, turn: 3, size: 6.4 },
    { x: 2.4, z: -8, turn: 4, size: 5.4 },
    { x: 4.7, z: -7.2, turn: 5, size: 6.1 },
    { x: 6.7, z: -5.7, turn: 0.7, size: 5.2 },
    { x: 8.6, z: -7.2, turn: 2.7, size: 6.3 },
  ],
};

/** One tent per side, behind it, its mouth towards the fire. */
export const TENTS: readonly Placed[] = [
  { x: -4, z: -3.5, turn: 0.65, size: 1.85 },
  { x: 4, z: -3.5, turn: -0.65, size: 1.85 },
];
