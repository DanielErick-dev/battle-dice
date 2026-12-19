import { seededRandom } from "@/game/domain/core/random";
import { smoothstepBetween } from "@/features/characters/shared/easing";
import type { Vec3 } from "@/features/shared/board/boardLayout";
import type { Sprite } from "./billboards";
import { hidesTile, type LinePoint } from "./centreLine";
import { hellHeight } from "./hellLand";

/** A fire may stand every this many points of the line, on either side. */
const EVERY = 4;
/** Tallest a fire may be where it stands between the camera and a tile. */
const LOW = 1.45;
/** Clear of the middle of any tile: past its slab's corners. */
const TILE_CLEARANCE = 1.95;
const APART = 1.8;

/** Fires breaking out of the rock beside the track: tall where they hide nothing, low in front of a tile. */
export function hellFires(line: readonly LinePoint[], positions: readonly Vec3[]): Sprite[] {
  const random = seededRandom(451);
  const fires: Sprite[] = [];
  for (let index = 2; index < line.length; index += EVERY) {
    for (const side of [-1, 1]) {
      const [skip, off, tall, seed] = [random(), random(), random(), random()];
      if (skip < 0.4) continue;
      const { x: lx, z: lz, wayX, wayZ } = line[index]!;
      const across = side * (1.95 + off * 0.75);
      const [x, z] = [lx + wayZ * across, lz - wayX * across];
      if (positions.some(([tx, , tz]) => Math.hypot(tx - x, tz - z) < TILE_CLEARANCE)) continue;
      if (fires.some((other) => Math.hypot(other.x - x, other.z - z) < APART)) continue;
      const y = hellHeight(line, x, z) - 0.06;
      const height = 2.1 + tall * 1.3;
      const size = hidesTile(positions, { x, z, top: y + height, radius: 0.1 }) ? LOW - tall * 0.35 : height;
      fires.push({ x, y, z, size, seed });
    }
  }
  return fires;
}

/** How strongly the fires light the rock at a spot: 1 at the foot of a tall one, 0 out of reach of them all. */
export function firelight(fires: readonly Sprite[], x: number, z: number): number {
  const light = fires.reduce((sum, fire) => {
    const reach = 0.5 + fire.size * 0.5;
    return sum + (1 - smoothstepBetween(0, reach, Math.hypot(fire.x - x, fire.z - z))) * Math.min(1, fire.size / 2);
  }, 0);
  return Math.min(1, light);
}
