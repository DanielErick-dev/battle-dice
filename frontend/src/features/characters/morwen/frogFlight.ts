import { clamp01, smoothstep } from "../shared/easing";
import { BEAST_MS, FLEE_CROUCH_SECONDS, FLEE_HOPS } from "./beastTiming";

/** Seconds from one landing to the next. */
export const HOP_SECONDS = (BEAST_MS.flee / 1000 - FLEE_CROUCH_SECONDS) / FLEE_HOPS;
/** How much of a hop it spends on the ground, gathering itself. */
const GROUNDED = 0.2;

export interface Flight {
  /** Which hop it is on: -1 while it crouches, FLEE_HOPS once there. */
  hop: number;
  /** How far along the way it is, 0 to 1. */
  along: number;
  /** How high in its arc, 0 to 1. */
  lift: number;
  /** Nose up as it leaves the ground (1), down as it comes back to it (-1). */
  pitch: number;
  /** How low it crouches, 0 to 1. */
  crouch: number;
}

/** A burning frog's flight, `age` seconds in: a crouch, then hops that touch the ground between. */
export function frogFlight(age: number): Flight {
  const t = age - FLEE_CROUCH_SECONDS;
  if (t < 0) return { hop: -1, along: 0, lift: 0, pitch: 0, crouch: smoothstep(clamp01(age / FLEE_CROUCH_SECONDS)) };
  const hop = Math.min(FLEE_HOPS, Math.floor(t / HOP_SECONDS));
  if (hop === FLEE_HOPS) return { hop, along: 1, lift: 0, pitch: 0, crouch: 0 };
  const share = t / HOP_SECONDS - hop;
  const air = clamp01((share - GROUNDED) / (1 - GROUNDED));
  return {
    hop,
    along: (hop + air) / FLEE_HOPS,
    lift: 4 * air * (1 - air),
    pitch: air > 0 ? Math.cos(Math.PI * air) : 0,
    crouch: air > 0 ? 0 : Math.sin(Math.PI * clamp01(share / GROUNDED)),
  };
}
