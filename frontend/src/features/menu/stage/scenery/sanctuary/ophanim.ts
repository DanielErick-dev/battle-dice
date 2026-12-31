/** The wheels within wheels behind Seraphiel, and what else moves as he lands (`since` seconds ago, null before). */
import { clamp01, smoothstep } from "@/features/characters/shared/easing";
import { wave } from "../kit/motion";

/** Each wheel: how far out and how wide its band is, how many eyes it bears, and how it leans and turns once awake. */
export const WHEELS = [
  { radius: 1.3, width: 0.13, eyes: 16, lean: 0.42, swing: 0.31, spin: 0.1 },
  { radius: 1.1, width: 0.115, eyes: 14, lean: -0.5, swing: 0.43, spin: -0.15 },
  { radius: 0.92, width: 0.1, eyes: 12, lean: 0.58, swing: 0.57, spin: 0.22 },
] as const;

const OPENING = 1.6;

/** How far the wheels have swung out of one another, 0 lying flat together to 1. */
export function openedAt(since: number | null): number {
  return since === null ? 0 : smoothstep(clamp01(since / OPENING));
}

/** A wheel's lean about x and about y, and how far round it has turned (radians). */
export function wheelAt(index: number, t: number, since: number | null): [x: number, y: number, z: number] {
  const { lean, swing, spin } = WHEELS[index]!;
  const open = openedAt(since);
  // A whirl on waking, spent in a few seconds.
  const flung = since === null ? 0 : Math.sign(spin) * 2.6 * (1 - Math.exp(-since * 0.8));
  return [
    wave(t, lean, swing, index * 1.3) * open,
    wave(t, lean, swing * 0.77, index * 2.1 + 1) * open,
    t * spin + flung,
  ];
}

/** How wide the eyes are, 0 shut to 1: a slit while he comes down, wide as he lands. */
export function gazeAt(since: number | null): number {
  return since === null ? 0 : clamp01((since - 0.15) / 0.5);
}

/** Clouds thrown back from under him, creeping in again (stage units). */
export function partedAt(since: number | null): number {
  if (since === null) return 0;
  return 0.6 * smoothstep(clamp01(since / 0.4)) * Math.exp(-Math.max(0, since - 0.4) * 0.35);
}

const FLIGHT_SECONDS = 8;

/** How far through its flight a dove is, null while it sits. */
export function doveAt(since: number | null, index: number): number | null {
  const through = ((since ?? -1) - index * 0.08) / FLIGHT_SECONDS;
  return through <= 0 || through >= 1 ? null : through;
}
