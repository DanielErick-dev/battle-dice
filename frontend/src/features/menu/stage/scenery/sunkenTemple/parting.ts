import { clamp01, smoothstep } from "@/features/characters/shared/easing";
import { wave } from "../kit/motion";
import { SEA } from "./layout";

/** The sea parts as his arms open (frame 46 of his intro's clip, 24 a second), and leaps as he lifts them. */
export const PART_AT = 46 / 24;
const OPEN_SECONDS = 1.8;
const LIFT_AT = 1.7;
/** Radians from the middle each half draws back to. */
const GAP = 0.66;
const LEAP = 0.28;

/** How far the sea has drawn back from the middle (radians), and how much taller it stands, `since` he began to part it. */
export function seaAt(t: number, since: number | null): { gap: number; swell: number } {
  const open = since === null ? 0 : smoothstep(clamp01(since / OPEN_SECONDS));
  const lifted = Math.max(0, (since ?? 0) - LIFT_AT);
  return {
    gap: open * (GAP + wave(t, 0.03, 0.6)),
    swell: wave(t, 0.03, 0.8) + LEAP * lifted * 2 * Math.exp(1 - lifted * 2),
  };
}

/** One fish going round in the sea: how deep it keeps, how fast, and where it started. */
export interface Swimmer {
  depth: number;
  speed: number;
  offset: number;
}

/** Where a fish is, and which way it's headed (radians up from level): it leaps where the sea is parted. */
export function swimAt({ depth, speed, offset }: Swimmer, t: number, gap: number) {
  const round = ((((t * speed) / SEA.round + offset) % 2) + 2) % 2;
  const angle = (round - 1) * SEA.round;
  const across = gap > 0.05 ? angle / gap : 1;
  const leaping = Math.abs(across) < 1;
  const height = 0.42 * Math.min(1, gap / GAP);
  return {
    angle,
    y: depth + wave(t, 0.03, 1.7, offset * 9) + (leaping ? height * (1 - across ** 2) : 0),
    pitch: leaping ? Math.atan((-2 * height * across) / Math.max(gap * SEA.radius, 0.2)) : 0,
    /** Shrunk away at the sea's far ends, where one lap turns into the next. */
    shown: clamp01((SEA.round - Math.abs(angle)) / 0.6),
  };
}

/** The Leviathan's round: a slow figure behind the trident, seen whole where the sea is parted. */
export function leviathanAt(t: number, ahead: number): [x: number, y: number, z: number] {
  const angle = t * 0.4 + ahead;
  return [Math.cos(angle) * 1.25, 1.12 + Math.sin(angle * 2 + 1) * 0.42, -1.5 - Math.sin(angle) * 0.42];
}
