import { CatmullRomCurve3, Vector3 } from "three";
import { TILE_HEIGHT, type Vec3 } from "@/features/shared/board/boardLayout";

/** The realm's floor lies this far under the middle of its tiles, so their slabs stand on it as low steps. */
const FLOOR_DROP = TILE_HEIGHT / 2 + 0.06;

/** One point along the middle of a track's floor, and the way across it there (unit, to the left of the way). */
export interface LinePoint {
  x: number;
  y: number;
  z: number;
  /** The way forward, flat and unit; the left of it is (wayZ, -wayX). */
  wayX: number;
  wayZ: number;
}

/** The middle of the floor under a track's tiles, smoothed, `past` units longer at each end, a point every `step`. */
export function centreLine(positions: readonly Vec3[], past: number, step = 0.4): LinePoint[] {
  const tiles = positions.map(([x, y, z]) => new Vector3(x, y - FLOOR_DROP, z));
  const [first, second] = tiles;
  const [last, beforeLast] = [tiles.at(-1), tiles.at(-2)];
  if (!first || !second || !last || !beforeLast) return [];
  const beyond = (end: Vector3, inner: Vector3) => end.clone().sub(inner).setY(0).setLength(past).add(end);
  const curve = new CatmullRomCurve3([beyond(first, second), ...tiles, beyond(last, beforeLast)], false, "centripetal");
  const count = Math.max(2, Math.round(curve.getLength() / step));
  return curve.getSpacedPoints(count).map(({ x, y, z }, index) => {
    const way = curve
      .getTangentAt(index / count)
      .setY(0)
      .normalize();
    return { x, y, z, wayX: way.x, wayZ: way.z };
  });
}

/** The point of the line nearest to a spot, and how far off it is. */
export function nearestPoint(line: readonly LinePoint[], x: number, z: number): { point: LinePoint; distance: number } {
  let best = { point: line[0]!, distance: Infinity };
  for (const point of line) {
    const distance = Math.hypot(point.x - x, point.z - z);
    if (distance < best.distance) best = { point, distance };
  }
  return best;
}

/** Depth a thing hides behind it per unit of its height, from the camera's usual angle (see BASE_DIRECTION). */
const HIDDEN_PER_HEIGHT = 12.5 / 12;
/** Room a tile and the figure on it take up round its middle. */
const TILE_ROOM = 1.7;

/** Whether something `top` high and `radius` wide at a spot would stand between the camera and one of the tiles. */
export function hidesTile(
  positions: readonly Vec3[],
  spot: { x: number; z: number; top: number; radius: number },
): boolean {
  return positions.some(([x, y, z]) => {
    if (Math.abs(x - spot.x) > spot.radius + TILE_ROOM) return false;
    const reach = Math.max(0, spot.top - y) * HIDDEN_PER_HEIGHT;
    return z < spot.z + TILE_ROOM && z > spot.z - reach - TILE_ROOM;
  });
}
