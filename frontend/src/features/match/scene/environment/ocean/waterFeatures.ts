import { Vector4 } from "three";

/** Rocks and bridge pillars standing in the stream (foam), and lamps near the water (reflections), at most. */
export const MAX_OBSTACLES = 40;
export const MAX_WATER_LAMPS = 10;

/** What stands in or over the water, read by the ocean shader; filled by the island, empty on other maps. */
export const waterFeatures = {
  /** x, z, radius at the waterline, unused. */
  uObstacles: { value: Array.from({ length: MAX_OBSTACLES }, () => new Vector4()) },
  uObstacleCount: { value: 0 },
  /** The lamp's world position, unused. */
  uWaterLamps: { value: Array.from({ length: MAX_WATER_LAMPS }, () => new Vector4()) },
  uWaterLampCount: { value: 0 },
};

/** Sets what stands in the water and which lamps shine on it (the first ones given, up to each limit). */
export function setWaterFeatures(
  obstacles: readonly { x: number; z: number; radius: number }[],
  lamps: readonly (readonly [number, number, number])[],
): void {
  const placed = obstacles.slice(0, MAX_OBSTACLES);
  placed.forEach(({ x, z, radius }, index) => waterFeatures.uObstacles.value[index]?.set(x, z, radius, 0));
  waterFeatures.uObstacleCount.value = placed.length;
  const lit = lamps.slice(0, MAX_WATER_LAMPS);
  lit.forEach(([x, y, z], index) => waterFeatures.uWaterLamps.value[index]?.set(x, y, z, 0));
  waterFeatures.uWaterLampCount.value = lit.length;
}

/** The lamps within `reach` of the water, nearest first: the only ones whose reflections show. */
export function lampsByWater<T>(lamps: readonly T[], toWater: (lamp: T) => number, reach: number): T[] {
  return lamps
    .map((lamp) => ({ lamp, distance: toWater(lamp) }))
    .filter(({ distance }) => distance <= reach)
    .sort((a, b) => a.distance - b.distance)
    .map(({ lamp }) => lamp);
}
