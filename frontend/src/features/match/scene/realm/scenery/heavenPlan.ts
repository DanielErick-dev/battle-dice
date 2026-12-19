import { seededRandom } from "@/game/domain/core/random";
import type { Vec3 } from "@/features/shared/board/boardLayout";
import type { Sprite } from "./billboards";
import { hidesTile, type LinePoint } from "./centreLine";

/** Half the width of heaven's promenade. */
export const WALK_HALF_WIDTH = 3.1;
/** A pair of columns and its arch stand over every this many tiles. */
const ARCH_EVERY = 4;
export const COLUMN_HEIGHT = 3.4;

/** An arch across the promenade: the middle of its span on the floor, and its turn (its span lies along local x). */
export interface Arch {
  x: number;
  y: number;
  z: number;
  turn: number;
}

/** Arches between two tiles rather than over one, so a column never stands beside a figure's head. */
export function heavenArches(line: readonly LinePoint[], positions: readonly Vec3[], every = ARCH_EVERY): Arch[] {
  return positions.flatMap(([x, , z], index) => {
    const next = positions[index + 1];
    if (index % every !== 1 || !next) return [];
    const [mx, mz] = [(x + next[0]) / 2, (z + next[2]) / 2];
    const point = line.reduce((best, candidate) =>
      Math.hypot(candidate.x - mx, candidate.z - mz) < Math.hypot(best.x - mx, best.z - mz) ? candidate : best,
    );
    return [{ x: point.x, y: point.y, z: point.z, turn: Math.atan2(point.wayX, point.wayZ) }];
  });
}

/** A floating island beside the promenade: its top's middle, its radius and turn. */
export interface Islet {
  x: number;
  y: number;
  z: number;
  radius: number;
  turn: number;
}

const ISLET_LIMIT = 9;
/** No further out than this to either side: a small board lies close by. */
const ISLETS_REACH = 6;
/** Tallest thing on an islet, per unit of its radius (see CelestialWalk). */
export const ISLET_TOP = 1.5;

export function heavenIslets(line: readonly LinePoint[], positions: readonly Vec3[]): Islet[] {
  const random = seededRandom(777);
  const xs = line.map(({ x }) => x);
  const zs = line.map(({ z }) => z);
  const [minX, maxX] = [Math.min(...xs) - ISLETS_REACH, Math.max(...xs) + ISLETS_REACH];
  const [minZ, maxZ] = [Math.min(...zs) - 4, Math.max(...zs) + 2];
  const islets: Islet[] = [];
  for (let attempt = 0; attempt < 400 && islets.length < ISLET_LIMIT; attempt++) {
    const [x, z] = [minX + random() * (maxX - minX), minZ + random() * (maxZ - minZ)];
    const islet = { x, y: 1.4 + random() * 2.6, z, radius: 0.8 + random() * 0.9, turn: random() * Math.PI * 2 };
    const clear = line.every((point) => Math.hypot(point.x - x, point.z - z) > WALK_HALF_WIDTH + islet.radius + 0.6);
    const apart = islets.every((other) => Math.hypot(other.x - x, other.z - z) > 5);
    const top = islet.y + islet.radius * ISLET_TOP;
    if (clear && apart && !hidesTile(positions, { x, z, top, radius: islet.radius })) islets.push(islet);
  }
  return islets;
}

const PUFFS = 90;

/** Clouds banked along both edges of the promenade and spreading out from it, all lower than its floor. */
export function heavenClouds(line: readonly LinePoint[]): Sprite[] {
  const random = seededRandom(88);
  return Array.from({ length: PUFFS }, () => {
    const { x, y, z, wayX, wayZ } = line[Math.floor(random() * line.length)]!;
    const size = 4 + random() * 4.5;
    const side = random() < 0.5 ? -1 : 1;
    const across = side * (WALK_HALF_WIDTH + size * 0.2 + random() ** 1.6 * 9);
    const puff = { x: x + wayZ * across, z: z - wayX * across, size, seed: random() };
    // Its top stays under the floor of the nearest stretch, which may be another bend, lower down.
    const floor = line.reduce(
      (lowest, point) =>
        Math.hypot(point.x - puff.x, point.z - puff.z) < size + 4 ? Math.min(lowest, point.y) : lowest,
      y,
    );
    return { ...puff, y: floor - size * 0.24 - 0.2 - random() * 0.8 };
  });
}
