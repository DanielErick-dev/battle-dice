/** The kiss she blows at whoever is at the menu, in seconds from her lips. */
export const SCREEN_KISS = {
  /** The heart swells on her lips before it sets off. */
  swell: 0.45,
  /** From her lips to the screen. */
  flight: 2.2,
  /** Its shards drifting apart against the screen. */
  burst: 1.9,
} as const;

/** Slow, like a heart half asleep. */
export const BEATS_PER_SECOND = 1.15;

/** How far of the way to the screen the heart is, `age` seconds after her kiss: it lingers, then rushes at you. */
export function approach(age: number): number {
  const t = Math.min(1, Math.max(0, (age - SCREEN_KISS.swell) / SCREEN_KISS.flight));
  return 0.35 * t + 0.65 * t ** 3;
}

/** The heart's size over its full one: swelling on her lips, then a double beat all the way. */
export function beatingSize(age: number): number {
  const swelling = Math.min(1, Math.max(0, age / SCREEN_KISS.swell));
  const grown = 1 - (1 - swelling) ** 3;
  const beat = (age * BEATS_PER_SECOND) % 1;
  const pulse = Math.exp(-(((beat - 0.12) / 0.06) ** 2)) + 0.6 * Math.exp(-(((beat - 0.34) / 0.07) ** 2));
  return grown * (1 + 0.14 * pulse);
}

/** How far the cracks have run through it (0 to 1): it looks whole until it is almost on you. */
export function cracking(age: number): number {
  const way = Math.min(1, Math.max(0, (age - SCREEN_KISS.swell) / SCREEN_KISS.flight));
  return Math.max(0, (way - 0.4) / 0.6) ** 1.5;
}

/** Seconds from her kiss until the heart reaches the screen. */
export const SCREEN_KISS_LANDS = SCREEN_KISS.swell + SCREEN_KISS.flight;
