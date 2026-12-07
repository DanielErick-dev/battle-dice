import { smoothstepBetween } from "@/features/characters/shared/easing";
import type { Placed } from "../shared/Instances";
import { noise } from "./terrainNoise";

/** How thick the undergrowth grows at a point, 0 (a clearing) to 1 (a thicket): broad patches, a few tiles across. */
export function thicket(x: number, z: number): number {
  return smoothstepBetween(0.28, 0.72, noise(x * 0.085 + 17, z * 0.085 - 5) * 0.75 + noise(x * 0.3, z * 0.3) * 0.25);
}

/** Plain grass thins into patches with bare ground between: below this the patch is bare. */
const GRASS_BARE = 0.34;
/** Meadow tufts grow this much fuller (more and taller blades, see GrassTufts) than plain grass. */
export const MEADOW_GROWTH = 1.2;

/** Whether a tuft of plain grass grows here (meadows always do). */
export function grassGrows(x: number, z: number): boolean {
  return noise(x * 0.16 - 23, z * 0.16 + 7) > GRASS_BARE;
}

/** Clearings (thicket under this) drop their bushes and rocks; thickets (over the other) gather more round each. */
const CLEARING = 0.22;
const THICKET = 0.62;
/** How many more bushes a thicket gathers round each, and how far from it. */
const GATHERED = 2;
const GATHER_REACH = { least: 0.7, more: 0.6 };

/**
 * Scenery gathered into natural patches instead of spread evenly: none in the clearings, and each bush in a thicket
 * joined by a couple more where `free` allows. Seeded by `random`, so it's the same every time for a board.
 */
export function clump(
  items: readonly Placed[],
  random: () => number,
  free: (x: number, z: number) => number | null,
): Placed[] {
  return items.flatMap((item) => {
    const growth = thicket(item.x, item.z);
    if (growth < CLEARING) return [];
    if (growth < THICKET) return [item];
    const gathered: Placed[] = [item];
    for (let index = 0; index < GATHERED; index++) {
      const angle = random() * Math.PI * 2;
      const reach = GATHER_REACH.least + random() * GATHER_REACH.more;
      const size = item.size * (0.6 + random() * 0.4);
      const [x, z] = [item.x + Math.cos(angle) * reach, item.z + Math.sin(angle) * reach];
      const y = free(x, z);
      if (y !== null) gathered.push({ ...item, x, y, z, size, turn: random() * Math.PI * 2 });
    }
    return gathered;
  });
}
