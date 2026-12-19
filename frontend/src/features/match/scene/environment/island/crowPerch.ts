import type { Group } from "three";
import type { Vec3 } from "@/features/shared/board/boardLayout";
import { figurePositions } from "../../token/figureTrack";
import { groundAt, trailNearest, type IslandShape } from "./terrain";
import { bend, X, Y, type Joint } from "@/features/shared/three/rig";

/** One crow every this many trail points, sat this far off the road's middle. */
const CROW_EVERY = 22;
const CROW_SIDE = 2.9;

type CrowAct = "look" | "peck" | "caw" | "hop" | "still";
const CROW_ACTS: readonly CrowAct[] = ["look", "peck", "look", "still", "peck", "caw", "look", "hop", "still"];
const ACT_SECONDS: Readonly<Record<CrowAct, number>> = { look: 1.6, peck: 1.1, caw: 0.9, hop: 0.6, still: 1.8 };

/** Where the crows sit: by the road every CROW_EVERY trail points, alternating sides, on open ground. */
export function crowSpots(shape: IslandShape, trail: readonly Vec3[]): CrowSpot[] {
  const spots: CrowSpot[] = [];
  for (let index = CROW_EVERY / 2; index < trail.length - 1; index += CROW_EVERY) {
    const [x0, , z0] = trail[index]!;
    const [x1, , z1] = trail[index + 1]!;
    const length = Math.hypot(x1 - x0, z1 - z0) || 1;
    const side = spots.length % 2 ? 1 : -1;
    const [x, z] = [x0 + ((z1 - z0) / length) * CROW_SIDE * side, z0 - ((x1 - x0) / length) * CROW_SIDE * side];
    const { height, cover } = groundAt(shape, x, z);
    if (cover === "sand" || cover === "bank" || trailNearest(shape, x, z).distance < CROW_SIDE * 0.7) continue;
    // Facing the road, to watch whoever comes by.
    spots.push({ x, y: height, z, yaw: Math.atan2(x0 - x, z0 - z) });
  }
  return spots;
}

export type CrowSpot = { x: number; y: number; z: number; yaw: number };

/** The figure nearest a spot on the ground, and how far. */
export function nearestFigure(spot: CrowSpot): { x: number; z: number; distance: number } {
  let best = { x: 0, z: 0, distance: Infinity };
  for (const position of figurePositions.values()) {
    const distance = Math.hypot(position.x - spot.x, position.z - spot.z);
    if (distance < best.distance) best = { x: position.x, z: position.z, distance };
  }
  return best;
}

type PerchRig = {
  chest: Joint | null;
  neck: Joint | null;
  head: Joint | null;
  beak: Joint | null;
  tail: Joint | null;
  offset: number;
  look: number;
};

/** A sat crow's round: a fixed loop of acts per crow, offset so they never move in step. */
export function perch(rig: PerchRig, holder: Group, spot: CrowSpot, time: number): void {
  const round = CROW_ACTS.reduce((sum, act) => sum + ACT_SECONDS[act], 0);
  let clockInRound = (time + rig.offset) % round;
  let act: CrowAct = "still";
  for (const candidate of CROW_ACTS) {
    if (clockInRound < ACT_SECONDS[candidate]) {
      act = candidate;
      break;
    }
    clockInRound -= ACT_SECONDS[candidate];
  }
  const t = clockInRound / ACT_SECONDS[act];
  const swell = Math.sin(t * Math.PI);
  const step = Math.floor((time + rig.offset) / round);

  bend(rig.head, Y, act === "look" ? Math.sin(t * Math.PI * 2) * 0.9 * (rig.look || 1) : 0);
  bend(rig.neck, X, act === "peck" ? Math.abs(Math.sin(t * Math.PI * 2)) * 0.9 : act === "caw" ? -swell * 0.35 : 0);
  bend(rig.chest, X, act === "peck" ? swell * 0.25 : 0);
  bend(rig.beak, X, act === "caw" ? Math.abs(Math.sin(t * Math.PI * 3)) * 0.35 : 0);
  bend(rig.tail, X, Math.sin(time * 1.7 + rig.offset) * 0.08 + (act === "hop" ? -swell * 0.3 : 0));

  // Each round's hop turns it a little; it stays on its spot.
  const yaw = spot.yaw + Math.sin(step * 1.9 + rig.offset) * 0.6 + (act === "hop" ? (t - 1) * 0.4 : 0);
  holder.position.set(spot.x, spot.y + (act === "hop" ? swell * 0.12 : 0), spot.z);
  holder.rotation.set(0, yaw, 0);
}
