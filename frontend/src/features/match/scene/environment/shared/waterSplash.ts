/** Splashes alive at once: a new one takes the oldest slot. */
export const SPLASH_SLOTS = 6;

interface Splash {
  x: number;
  z: number;
  size: number;
  /** World seconds it began, or NaN until WaterSplashes stamps it on its next frame. */
  at: number;
}

/** The splashes on the water, filled by splashWater and drawn by WaterSplashes (one per map with water). */
export const splashQueue = {
  slots: Array.from({ length: SPLASH_SLOTS }, (): Splash => ({ x: 0, z: 0, size: 0, at: -Infinity })),
  next: 0,
  /** Gives the splashes made since the last frame their start time. */
  stamp(now: number): void {
    for (const splash of this.slots) if (Number.isNaN(splash.at)) splash.at = now;
  },
  reset(): void {
    this.slots.forEach((splash) => Object.assign(splash, { size: 0, at: -Infinity }));
    this.next = 0;
  },
};

/** Something broke the water's surface at (x, z): rings spread and droplets fly, `size` 1 for a leaping dragon. */
export function splashWater(x: number, z: number, size = 1): void {
  const splash = splashQueue.slots[splashQueue.next];
  if (!splash) return;
  Object.assign(splash, { x, z, size, at: Number.NaN });
  splashQueue.next = (splashQueue.next + 1) % SPLASH_SLOTS;
}

/** Seconds since a splash began; a long way past for an empty slot or one not stamped yet. */
export function splashAge(splash: Splash, now: number): number {
  return Number.isFinite(splash.at) ? now - splash.at : 99;
}
