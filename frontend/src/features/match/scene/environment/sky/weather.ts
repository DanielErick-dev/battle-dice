/** How much of the moon a passing cloud covers at `time` (0 clear, 1 hidden): slow, never quite periodic. */
export function moonCover(time: number): number {
  const drift = Math.sin(time * 0.071) * 0.5 + Math.sin(time * 0.043 + 1.7) * 0.35 + Math.sin(time * 0.19 + 0.4) * 0.15;
  return Math.min(1, Math.max(0, (drift - 0.15) * 1.6));
}

/** Seconds between distant lightning strikes (at least, plus up to the spread), and how long a flash glows. */
const LIGHTNING_EVERY = 31;
const LIGHTNING_SPREAD = 23;
const FLASH_SECONDS = 0.55;

/** Which strike `time` falls in, as a number 0 to 1 the same for the whole strike (where in the sky it hits). */
export function strikeSeed(time: number): number {
  const slot = Math.floor(time / (LIGHTNING_EVERY + LIGHTNING_SPREAD));
  return (((Math.sin(slot * 78.233) * 43758.5453) % 1) + 1) % 1;
}

/** A distant lightning flash's brightness at `time` (0 most of the time): a sharp double flicker, then dark. */
export function lightning(time: number): number {
  // A strike's slot and its place in it, the same for everyone at the same time (no stored state).
  const period = LIGHTNING_EVERY + LIGHTNING_SPREAD;
  const slot = Math.floor(time / period);
  const offset = (((Math.sin(slot * 12.9898) * 43758.5453) % 1) + 1) % 1;
  const since = time - (slot * period + offset * LIGHTNING_SPREAD + LIGHTNING_EVERY / 2);
  if (since < 0 || since > FLASH_SECONDS) return 0;
  const share = since / FLASH_SECONDS;
  // Two flickers, the first the brightest.
  return Math.max(0, Math.sin(share * Math.PI * 2.4)) * (1 - share);
}
