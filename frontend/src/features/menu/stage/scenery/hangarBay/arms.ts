/** The service arms' moves: where each one's tool goes, and how its joints get it there. */
import { clamp01, smoothstep } from "@/features/characters/shared/easing";
import { ARM } from "./layout";

type Point = readonly [number, number, number];

export interface Joints {
  /** Turned about the upright. */
  yaw: number;
  /** The upper arm's lean from upright, towards the target. */
  shoulder: number;
  /** The forearm's bend from the upper arm's line. */
  elbow: number;
}

/** Joints that put the wrist at `to`, elbow up; beyond its reach the arm just stretches that way. */
export function reachFor([x, y, z]: Point, base: { x: number; z: number }): Joints {
  const [across, ahead, up] = [x - base.x, z - base.z, y - ARM.shoulder];
  const out = Math.hypot(across, ahead);
  const away = Math.min(ARM.upper + ARM.fore - 0.001, Math.max(0.12, Math.hypot(out, up)));
  const cosine = (a: number, b: number, c: number) =>
    Math.acos(Math.min(1, Math.max(-1, (a * a + b * b - c * c) / (2 * a * b))));
  return {
    yaw: Math.atan2(across, ahead),
    shoulder: Math.atan2(out, up) - cosine(ARM.upper, away, ARM.fore),
    elbow: Math.PI - cosine(ARM.upper, ARM.fore, away),
  };
}

/** What the right-hand arm goes over on her, one after another; the left-hand one mirrors it, out of step. */
const STOPS: readonly Point[] = [
  [0.42, 1.36, 0.02],
  [0.5, 0.98, 0.22],
  [0.4, 0.5, 0.16],
  [0.58, 1.62, 0.12],
  [0.46, 0.76, 0.3],
];
const STOP_SECONDS = 2.6;
const TRAVEL_SECONDS = 0.8;
/** Slumped, its tool nearly on the deck. */
const SLUMPED: Point = [0.62, 0.2, 0.2];
const WAKE_SECONDS = 1.3;

const between = (a: Point, b: Point, share: number): Point => [
  a[0] + (b[0] - a[0]) * share,
  a[1] + (b[1] - a[1]) * share,
  a[2] + (b[2] - a[2]) * share,
];

/** Where the tool of the arm on `side` (-1 or 1) is `since` seconds after the power comes on (below 0 before). */
export function toolAt(since: number, side: number): { at: Point; working: boolean } {
  const clock = since - 0.5 + (side < 0 ? 0 : 0.35);
  const awake = smoothstep(clamp01(clock / WAKE_SECONDS));
  const rounds = Math.max(0, clock - WAKE_SECONDS) / STOP_SECONDS + (side < 0 ? 0.5 : 0);
  const stop = Math.floor(rounds);
  const spent = (rounds - stop) * STOP_SECONDS;
  const pick = (index: number) => STOPS[(index * (side < 0 ? 2 : 3)) % STOPS.length]!;
  const [x, y, z] = between(
    SLUMPED,
    between(
      pick(stop),
      pick(stop + 1),
      smoothstep(clamp01((spent - (STOP_SECONDS - TRAVEL_SECONDS)) / TRAVEL_SECONDS)),
    ),
    awake,
  );
  return {
    at: [x * side, y, z],
    working: clock > WAKE_SECONDS && spent > 0.35 && spent < STOP_SECONDS - TRAVEL_SECONDS - 0.35,
  };
}

/** How far a drone is up off the deck: each takes off in its turn (`order`), with a wobble. */
export function flownAt(since: number, order: number): number {
  const clock = clamp01((since - 0.9 - order * 0.45) / 1.4);
  return smoothstep(clock) * (1 + 0.12 * Math.sin(clock * Math.PI * 3) * (1 - clock));
}
