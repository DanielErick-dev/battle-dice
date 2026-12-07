/** The body's weight answering its motion: leaning into a start, back against a stop, into a turn (a damped spring). */
export interface Inertia {
  /** Forward tilt (radians, + leans forward) and its rate. */
  pitch: number;
  pitchRate: number;
  /** Sideways tilt into a turn (radians, + leans right) and its rate. */
  roll: number;
  rollRate: number;
  /** Last frame's forward speed and heading, to tell speeding up and turning. */
  speed: number;
  heading: number;
}

export function createInertia(): Inertia {
  return { pitch: 0, pitchRate: 0, roll: 0, rollRate: 0, speed: 0, heading: 0 };
}

/** How hard the spring pulls and how much it's damped (a little under critical, so it settles with one small sway). */
const STIFFNESS = 70;
const DAMPING = 13;
/** Lean per unit of speed-up, a runner's steady lean per unit of speed, and roll per unit of turn × speed. */
const PITCH_PER_ACCEL = 0.011;
const PITCH_PER_SPEED = 0.018;
const ROLL_PER_TURN = 0.035;
const MAX_PITCH = 0.16;
const MAX_ROLL = 0.13;

function clamp(value: number, limit: number): number {
  return Math.max(-limit, Math.min(limit, value));
}

function spring(value: number, rate: number, target: number, delta: number): [number, number] {
  const next = rate + ((target - value) * STIFFNESS - rate * DAMPING) * delta;
  return [value + next * delta, next];
}

/**
 * Steps the lean for a figure moving at `speed` (world units a second along its facing) towards `heading`;
 * `free` false (seated, leaping, hidden) lets the body straighten.
 */
export function stepInertia(state: Inertia, speed: number, heading: number, delta: number, free: boolean): Inertia {
  if (delta <= 0) return state;
  // Small steps keep the spring stable through a slow frame.
  const step = Math.min(delta, 1 / 30);
  let turn = heading - state.heading;
  turn = Math.atan2(Math.sin(turn), Math.cos(turn));
  const accel = (speed - state.speed) / delta;
  const pitchTarget = free ? clamp(accel * PITCH_PER_ACCEL + speed * PITCH_PER_SPEED, MAX_PITCH) : 0;
  const rollTarget = free ? clamp((turn / delta) * speed * ROLL_PER_TURN, MAX_ROLL) : 0;
  const [pitch, pitchRate] = spring(state.pitch, state.pitchRate, pitchTarget, step);
  const [roll, rollRate] = spring(state.roll, state.rollRate, rollTarget, step);
  return { pitch, pitchRate, roll, rollRate, speed, heading };
}
