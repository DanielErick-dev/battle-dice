import { seededRandom } from "@/game/domain/core/random";
import type { Placed } from "../shared/Instances";
import { trailDistance, type IslandShape } from "./terrain";

/** Eyes keep at least this far from the trail's middle: deep in the trees, never by the road. */
export const EYES_OFF_TRAIL = 5;
/** How far from the trunk they peer out, and how high (a wolf's head to a man's). */
const BESIDE_TRUNK = 0.9;
const EYE_HEIGHT = { least: 0.45, more: 0.6 };

/** Where pairs of eyes watch from among the pines, at most `count`, the same every time for a board. */
export function eyeSpots(trees: readonly Placed[], shape: IslandShape, count: number): [number, number, number][] {
  const random = seededRandom(661);
  const spots: [number, number, number][] = [];
  for (const tree of trees) {
    if (spots.length >= count) break;
    const angle = random() * Math.PI * 2;
    const [x, z] = [tree.x + Math.cos(angle) * BESIDE_TRUNK, tree.z + Math.sin(angle) * BESIDE_TRUNK];
    if (random() < 0.4 || trailDistance(shape, x, z) < EYES_OFF_TRAIL) continue;
    spots.push([x, tree.y + EYE_HEIGHT.least + random() * EYE_HEIGHT.more, z]);
  }
  return spots;
}
