import { Vector3 } from "three";

/** A creature's place on the ground, walked towards wherever it wants to be. */
export interface Prowler {
  at: Vector3;
  yaw: number;
  /** Units a second it moved at in the last frame. */
  pace: number;
  placed: boolean;
}

export function createProwler(): Prowler {
  return { at: new Vector3(), yaw: 0, pace: 0, placed: false };
}

/** Closer than this it's there. */
const ARRIVED = 0.06;
const TURN_RATE = 7;

/** `yaw` turned towards `wanted` the short way round. */
export function turned(yaw: number, wanted: number, share: number): number {
  const gap = Math.atan2(Math.sin(wanted - yaw), Math.cos(wanted - yaw));
  return yaw + gap * Math.min(1, share);
}

export function facingTo(from: Vector3, to: Vector3): number {
  return Math.atan2(to.x - from.x, to.z - from.z);
}

/** Goes to `goal` at up to `speed`, looking where it goes, then at `watch` once there. True while on the way. */
export function prowl(beast: Prowler, goal: Vector3, watch: Vector3 | null, speed: number, delta: number): boolean {
  const distance = beast.at.distanceTo(goal);
  const moving = distance > ARRIVED;
  if (moving) {
    const step = Math.min(distance, Math.min(speed, distance * 6 + 0.4) * delta);
    beast.yaw = turned(beast.yaw, facingTo(beast.at, goal), delta * TURN_RATE * 1.6);
    beast.at.lerp(goal, step / distance);
    beast.pace = delta > 0 ? step / delta : 0;
  } else {
    beast.pace = 0;
    if (watch && watch.distanceToSquared(beast.at) > 0.01)
      beast.yaw = turned(beast.yaw, facingTo(beast.at, watch), delta * TURN_RATE);
  }
  return moving;
}

/** Where on the road to cross at a point over water; null on solid ground. */
export type Crossing = (x: number, z: number) => readonly [number, number] | null;

/** How far off its straight way a creature is drawn: over the bridge while that way runs over water. */
export interface Detour {
  x: number;
  z: number;
  lift: number;
}

const DETOUR_RATE = 12;
/** On top of the road's stones, over the ground beside them. */
const ROAD_TOP = 0.16;

export function detour(way: Detour, at: Vector3, crossing: Crossing, delta: number): Detour {
  const road = crossing(at.x, at.z);
  const share = Math.min(1, delta * DETOUR_RATE);
  way.x += ((road ? road[0] - at.x : 0) - way.x) * share;
  way.z += ((road ? road[1] - at.z : 0) - way.z) * share;
  way.lift += ((road ? Math.max(0, ROAD_TOP - at.y) : 0) - way.lift) * share;
  return way;
}
