import { clamp01 } from "@/features/characters/shared/easing";
import { wave } from "../kit/motion";

/** Radians it tips by at rest, breathing as a scale in still air does. */
const REST = 0.05;
/** The swing its columns' arrival sets off, and how fast it dies down. */
const KICK = 0.26;
const SETTLE = 0.55;
const SWING_RATE = 2.3;
/** A pan trails its arm: how much of the swing shows in its chains. */
const TRAIL = 0.5;

/** The great scale at time `t`, `since` seconds after the ground shook it (null before): its beam's tilt and its pans' sway. */
export function weighing(t: number, since: number | null): { tilt: number; sway: number } {
  const shaken = since === null || since < 0 ? 0 : KICK * Math.exp(-since * SETTLE);
  const swing = (since ?? 0) * SWING_RATE;
  return {
    tilt: wave(t, REST, 0.6) + wave(t, REST * 0.4, 1.37, 1) + shaken * Math.sin(swing),
    sway: wave(t, 0.02, 0.9, 2) + TRAIL * shaken * Math.sin(swing - 0.7),
  };
}

/** The doves take fright as the columns lock home, one after another, and are back on them this much later. */
const FRIGHT = 0.95;
const FLIGHT_SECONDS = 7.5;

/** How far through its flight a dove is, null while it sits. */
export function dovesAt(since: number | null, index: number): number | null {
  const through = ((since ?? -1) - FRIGHT - index * 0.09) / FLIGHT_SECONDS;
  return through <= 0 || through >= 1 ? null : through;
}

/** How far up its column the ivy has grown, 0 to a little past 1 so the last leaves open too. */
export function ivyAt(since: number | null): number {
  return 1.2 * clamp01(((since ?? 0) - 0.7) / 4.5);
}
