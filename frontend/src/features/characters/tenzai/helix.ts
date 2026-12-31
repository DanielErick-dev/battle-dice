/** The Convergence's shape: four strands climbing round him in one helix, drawn in tight, then flung outwards. */
import type { Chain } from "./stream";
import { clamp01, easeOut } from "./palette";

/** Seconds from the first wisp to the burst, and from there until nothing is left. */
export const GATHER_SECONDS = 1.15;
export const BURST_SECONDS = 0.65;

/** How many radians a strand trails behind its head, and how far below it its tail hangs. */
const TRAIL = 4.4;
const DROP = 1.6;
const TOP = 2.05;

/** Where a strand is `share` of the way down from its head, `t` seconds in; `phase` sets the strands apart. */
export function helixAt(phase: number, share: number, t: number): [number, number, number] {
  const gathered = clamp01(t / GATHER_SECONDS);
  const burst = easeOut(clamp01((t - GATHER_SECONDS) / BURST_SECONDS));
  // It whirls faster and faster.
  const turn = phase + 2.4 * t + 4.6 * t * t - share * TRAIL * (0.35 + 0.65 * gathered);
  const y = Math.max(0.06, TOP * easeOut(gathered) - share * DROP * gathered);
  const wide = 1.45 - 0.62 * gathered - 0.16 * (y / TOP);
  const out = wide + burst * (2.3 - 0.8 * share);
  return [Math.cos(turn) * out, y * (1 - 0.45 * burst), Math.sin(turn) * out];
}

/** How much of it there is: welling up, whole, then spent by the burst. */
export function helixPower(t: number): number {
  return clamp01(t / 0.3) * (1 - clamp01((t - GATHER_SECONDS - 0.12) / (BURST_SECONDS - 0.12)));
}

export function helixInto(chain: Chain, phase: number, t: number): void {
  const count = chain.length / 3;
  for (let i = 0; i < count; i++) chain.set(helixAt(phase, i / (count - 1), t), i * 3);
}
