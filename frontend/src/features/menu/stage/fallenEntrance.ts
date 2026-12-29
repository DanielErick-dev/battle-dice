// The fallen angel's entrance, in seconds after he breaks loose (CharacterDefinition.introBurstSeconds).

const FOLD_SECONDS = 0.5;
const SNAP_SECONDS = 0.16;
const HOLD_SECONDS = 0.9;
const SETTLE_SECONDS = 0.8;
const FOLDED = 0.8;
const THROWN = -0.95;
const GUST_SECONDS = 1.1;

/** Wings' `stroke`: drawn in while he strains, thrown wide as he breaks loose, null once they beat on their own. */
export function unchainedStroke(since: number): number | null {
  if (since < -FOLD_SECONDS) return FOLDED * Math.min(1, Math.max(0, 1 + (since + FOLD_SECONDS) / FOLD_SECONDS));
  if (since < 0) return FOLDED;
  if (since < SNAP_SECONDS) return FOLDED + (THROWN - FOLDED) * (since / SNAP_SECONDS);
  const settling = (since - SNAP_SECONDS - HOLD_SECONDS) / SETTLE_SECONDS;
  if (settling >= 1) return null;
  const eased = Math.max(0, settling);
  return THROWN * (1 - eased ** 2 * (3 - 2 * eased));
}

/** How hard the stage shakes, 0 to 1: all at once, then dying down. */
export function unchainedGust(since: number): number {
  return since < 0 || since > GUST_SECONDS ? 0 : (1 - since / GUST_SECONDS) ** 2;
}
