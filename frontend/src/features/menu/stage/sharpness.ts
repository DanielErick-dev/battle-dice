/** Pixels drawn per screen pixel at most, from a computer that keeps up to one that can't. */
export const SHARPNESS = [1.5, 1, 0.8] as const;

/** What `step` draws on this screen: never more than it has, but the last step goes under even a plain one. */
export function sharpest(step: number, screen: number): number {
  return Math.min(SHARPNESS[Math.min(step, SHARPNESS.length - 1)]!, Math.max(1, screen));
}
