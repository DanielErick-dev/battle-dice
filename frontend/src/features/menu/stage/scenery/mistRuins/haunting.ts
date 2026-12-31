import { smoothstepBetween } from "@/features/characters/shared/easing";

/** The gate wakes this far into his entrance. */
export const WAKES_AT = 0.4;
/** How bright it stays once it has opened. */
const EMBER = 0.62;
const SHADES_SECONDS = 9;

/** How awake the gate is, 0 to 1: a flood of light as it opens, then a steady glow. */
export function awakeAt(since: number | null): number {
  if (since === null) return 0;
  return smoothstepBetween(0, 0.9, since) * (EMBER + (1 - EMBER) * Math.exp(-Math.max(0, since - 0.9) * 0.6));
}

/** The shades' way out of the gate: how far they've come (0 to 1) and how plainly they show, over and over. */
export function shadesAt(since: number | null): { come: number; shown: number } {
  const lived = (since ?? -1) - 0.5;
  if (lived < 0) return { come: 0, shown: 0 };
  const come = (lived / SHADES_SECONDS) % 1;
  return { come, shown: smoothstepBetween(0, 0.15, come) * (1 - smoothstepBetween(0.6, 1, come)) };
}
