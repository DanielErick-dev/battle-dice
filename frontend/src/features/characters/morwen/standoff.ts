import type { Vector3 } from "three";

type Ground = (x: number, z: number) => number | null | undefined;

const WAYS = 24;
/** How much facing straight back down the road makes up for a worse view. */
const ROAD_PULL = 0.15;

/**
 * The way from `prey` the wolf comes at it (and is thrown back) so the camera sees it from the side, over dry ground
 * out to `reach`. With water all round, `back` down the road.
 */
export function standoff(
  prey: Vector3,
  camera: Vector3,
  back: readonly [number, number, number],
  ground: Ground,
  reach: number,
): { x: number; z: number; onRoad: boolean } {
  const view = Math.atan2(camera.x - prey.x, camera.z - prey.z);
  const road = Math.atan2(back[0], back[2]);
  let best = { x: Math.sin(road), z: Math.cos(road), onRoad: true };
  let score = -Infinity;
  for (let way = 0; way < WAYS; way++) {
    const angle = (way / WAYS) * Math.PI * 2;
    const [x, z] = [Math.sin(angle), Math.cos(angle)];
    if ([0.5, 0.75, 1].some((share) => ground(prey.x + x * reach * share, prey.z + z * reach * share) === null))
      continue;
    const seen = Math.abs(Math.sin(angle - view)) + ROAD_PULL * Math.cos(angle - road);
    if (seen > score) [score, best] = [seen, { x, z, onRoad: false }];
  }
  return best;
}
