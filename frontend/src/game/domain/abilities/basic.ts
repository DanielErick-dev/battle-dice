import type { AbilityId } from "./ability";

// The abilities with no mechanic of their own: a number that changes the turn, the roll or the hand.

export const DORMANT_FURY_MULTIPLIER = 3;

export function cardsPerTurn(abilityInUse: AbilityId | null): number {
  return abilityInUse === "doubleCast" ? 2 : 1;
}

export function rollMultiplier(abilityInUse: AbilityId | null): number {
  return abilityInUse === "dormantFury" ? DORMANT_FURY_MULTIPLIER : 1;
}
