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
