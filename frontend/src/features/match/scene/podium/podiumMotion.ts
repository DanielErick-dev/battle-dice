/** How figures without a victory clip carry themselves on the podium, moving the body as a whole. */

export interface BodyMotion {
  lift: number;
  /** Vertical scale: below 1 squashed, above 1 stretched. */
  stretch: number;
  /** Turn round the vertical, in radians. */
  turn: number;
}

export const STANDING: BodyMotion = { lift: 0, stretch: 1, turn: 0 };

/** One jump and the rest after it. */
export const CHEER_SECONDS = 1.7;
/** Share of the cycle spent crouching before the jump, in the air, and settling after it. */
const CROUCH = 0.12;
const AIR = 0.32;
const SETTLE = 0.18;
const JUMP_HEIGHT = 0.26;
/** Every so many jumps, one with a full spin. */
export const SPIN_EVERY = 3;

/** The champion's jumps for joy, `t` seconds after they start. */
export function cheer(t: number): BodyMotion {
  if (t < 0) return STANDING;
  const jump = Math.floor(t / CHEER_SECONDS);
  const phase = t / CHEER_SECONDS - jump;
  if (phase < CROUCH) return { ...STANDING, stretch: 1 - 0.06 * Math.sin((phase / CROUCH) * (Math.PI / 2)) };
  if (phase < CROUCH + AIR) {
    const air = (phase - CROUCH) / AIR;
    const spin = jump % SPIN_EVERY === SPIN_EVERY - 1;
    return {
      lift: 4 * JUMP_HEIGHT * air * (1 - air),
      // From the crouch, through a stretch at take-off, back into the landing.
      stretch: 0.94 + 0.09 * Math.sin(air * Math.PI),
      turn: spin ? air * air * (3 - 2 * air) * Math.PI * 2 : 0,
    };
  }
  const settled = Math.min(1, (phase - CROUCH - AIR) / SETTLE);
  return { ...STANDING, stretch: 1 - 0.06 * (1 - settled) * Math.cos(settled * Math.PI * 1.5) };
}
