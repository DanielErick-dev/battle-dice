import type { PropId } from "@/features/characters/core/props";
import type { Placed as Tuft } from "@/features/match/scene/environment/shared/Instances";
import { seededRandom } from "@/game/domain/core/random";
import { FIRE } from "./layout";

/** A prop set down in the clearing; `size` is its height. */
export interface Placed {
  x: number;
  z: number;
  turn: number;
  size: number;
}

/** The clearing's props, off everyone's spots. */
export const CLEARING: Readonly<Partial<Record<PropId, readonly Placed[]>>> = {
  campfire: [{ ...FIRE, turn: 0, size: 0.55 }],
  islandMossyRocks: [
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

/** Logs to sit on, in front of the fire; `size` is their length. */
export const LOGS: readonly Placed[] = [
  { x: -1.05, z: 1.75, turn: 0.42, size: 1.15 },
  { x: 1.15, z: 1.72, turn: -0.5, size: 1.05 },
];

/** One tent per side, behind it, its mouth towards the fire. */
export const TENTS: readonly Placed[] = [
  { x: -4, z: -3.5, turn: 0.65, size: 1.85 },
  { x: 4, z: -3.5, turn: -0.65, size: 1.85 },
];

/** Grass keeps off the trodden ground: how bare it is there runs along the row of figures, as in CampGround. */
function fromTrodden(x: number, z: number): number {
  return Math.hypot((x - FIRE.x) * 0.62, z - FIRE.z);
}

function scattered(
  seed: number,
  count: number,
  least: number,
  make: (away: number, random: () => number) => Partial<Tuft>,
): Tuft[] {
  const random = seededRandom(seed);
  const tufts: Tuft[] = [];
  while (tufts.length < count) {
    const [x, z] = [(random() - 0.5) * 15, 8 - random() ** 0.9 * 16];
    const away = fromTrodden(x, z);
    if (away < least + random() * 1.3) continue;
    // Pressed flat where the tents stand.
    if (TENTS.some((tent) => Math.hypot(tent.x - x, tent.z - z) < 1.3)) continue;
    tufts.push({ x, y: 0, z, size: 1, turn: random() * Math.PI * 2, tilt: 0, ...make(away, random) });
  }
  return tufts;
}

/** Short grass thickening away from the fire, some of it dry. */
export const TURF: readonly Tuft[] = scattered(31, 7000, 1.1, (away, random) => ({
  size: 0.65 + Math.min(0.55, away * 0.09) + random() * 0.6,
  color: random() < 0.22 ? "#fff0c0" : "#ffffff",
}));
/** Tufts standing over it, and the tall stuff nobody has walked through. */
export const MEADOW: readonly Tuft[] = scattered(53, 330, 1.7, (_, random) => ({ size: 0.4 + random() * 0.4 }));
export const TALL_GRASS: readonly Tuft[] = scattered(77, 60, 4, (_, random) => ({ size: 0.9 + random() * 0.5 }));
