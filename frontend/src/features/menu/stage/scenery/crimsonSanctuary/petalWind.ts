/** Seconds from one gust to the next, and how long each blows. */
export const GUST_EVERY = 11;
const GUST_LASTS = 3.2;
/** Units a second a petal sinks in still air, and the wind's strongest lift and swirl. */
const SINKS = 0.16;
const LIFTS = 0.75;
const SWIRLS = 1.5;
/** How quickly a petal takes up the speed of the air round it (per second). */
const DRAG = 2.4;
/** The wind that frees a petal lying on the marble. */
const FREES = 0.3;

/** The hall's wind at time `t`, 0 to 1: still, then one gust; curtains, flames and petals all answer to it. */
export function gustAt(t: number): number {
  const into = ((t % GUST_EVERY) - (GUST_EVERY - GUST_LASTS)) / GUST_LASTS;
  return into <= 0 ? 0 : Math.sin(into * Math.PI) ** 2;
}

/** A petal in the air or lying on the floor (y = 0); moved in place by `blow`. */
export interface WindPetal {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** Its own rhythm, so no two rock together. */
  phase: number;
  /** How far it has tumbled, in radians; it stops where it lies. */
  turned: number;
}

/** Moves a petal by `delta` seconds: it rocks down, rests, and a gust picks it up in a spiral round the middle. */
export function blow(petal: WindPetal, delta: number, t: number, { radius, top }: { radius: number; top: number }) {
  const gust = gustAt(t);
  if (petal.y <= 0 && gust < FREES) {
    petal.y = petal.vx = petal.vy = petal.vz = 0;
    return;
  }
  const out = Math.hypot(petal.x, petal.z) || 1;
  const [awayX, awayZ] = [petal.x / out, petal.z / out];
  // Past the rim the air turns back in, so none is ever lost.
  const inward = Math.max(0, out - radius) * 3;
  const swirl = SWIRLS * gust * Math.min(1, out);
  const rock = petal.phase + t * 2.1;
  const air = {
    x: -awayZ * swirl - awayX * inward + Math.sin(rock) * 0.16,
    y: -SINKS + LIFTS * gust * (0.6 + 0.4 * Math.sin(petal.phase * 5)),
    z: awayX * swirl - awayZ * inward + Math.cos(rock * 0.8) * 0.12,
  };
  const taken = 1 - Math.exp(-DRAG * delta);
  petal.vx += (air.x - petal.vx) * taken;
  petal.vy += (air.y - petal.vy) * taken;
  petal.vz += (air.z - petal.vz) * taken;
  petal.x += petal.vx * delta;
  petal.y = Math.min(top, Math.max(0, petal.y + petal.vy * delta));
  petal.z += petal.vz * delta;
  petal.turned += delta * (1.2 + Math.hypot(petal.vx, petal.vz) * 3);
}
