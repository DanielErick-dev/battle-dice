import { playerIn, updatePlayer, type Draft } from "../core/draft";
import type { AbilityId } from "./ability";
import type { Player, PlayerId } from "../core/state";
import { isPassive } from "./ability";

export const ABILITY_CYCLE = 3;
/** The strongest abilities take longer to come back. */
export const LONG_ABILITY_CYCLE = 5;
const OCULAR_AWAKENING_CYCLE = 6;
/** Hell's Drag and Time Warp take a whole opponent out of the race: the slowest to return. */
const HELLS_DRAG_CYCLE = 7;
export const TIME_WARP_CYCLE = 7;
export const VERDICT_CYCLE = 4;
/** Zarek's Void also feeds on every trap, and seizing empties it: it must come back fast. */
export const VOID_CYCLE = 4;
const FACE_THEFT_CYCLE = 4;
/** Bjorn's Untamed Fury comes back fast, but only charges once it has worn off. */
const UNTAMED_CYCLE = 2;
const ABYSSAL_DOMINION_CYCLE = 4;
/** The Great Inversion turned out too strong at 5 (playtest 2026-12-20). */
const INVERSION_CYCLE = 8;

const BEAST_CALL_CYCLE = 6;

/** Own turns to charge each ability; a new ability doesn't compile until it has one. */
const ABILITY_CYCLES: Readonly<Record<AbilityId, number>> = {
  doubleCast: ABILITY_CYCLE,
  crimsonBall: LONG_ABILITY_CYCLE,
  theVoid: VOID_CYCLE,
  fourElements: LONG_ABILITY_CYCLE,
  seraphielBlessing: ABILITY_CYCLE,
  grandInversion: INVERSION_CYCLE,
  cardGamble: ABILITY_CYCLE,
  beastCall: BEAST_CALL_CYCLE,
  dormantFury: LONG_ABILITY_CYCLE,
  arrowRain: LONG_ABILITY_CYCLE,
  resurrection: LONG_ABILITY_CYCLE,
  poisonedContract: LONG_ABILITY_CYCLE,
  faceTheft: FACE_THEFT_CYCLE,
  fairyBloom: LONG_ABILITY_CYCLE,
  abyssalDominion: ABYSSAL_DOMINION_CYCLE,
  fireZone: LONG_ABILITY_CYCLE,
  untamed: UNTAMED_CYCLE,
  empPulse: LONG_ABILITY_CYCLE,
  ocularAwakening: OCULAR_AWAKENING_CYCLE,
  hellsDrag: HELLS_DRAG_CYCLE,
  timeWarp: TIME_WARP_CYCLE,
  silentVerdict: VERDICT_CYCLE,
  // Passive: never charges (see chargeAbility).
  weeding: ABILITY_CYCLE,
};

export function abilityCycle(ability: AbilityId | null): number {
  return ability === null ? ABILITY_CYCLE : ABILITY_CYCLES[ability];
}

export function isAbilityReady(player: Player): boolean {
  return player.ability !== null && player.abilityCharge >= abilityCycle(player.ability);
}

/**
 * Untamed, held Time Warp and Akane with his scarlet fire still burning (`fireLit`) don't charge, unless `fromBoard`
 * (a charge tile always fills a turn).
 */
export function chargeAbility(
  player: Player,
  { fromBoard = false, fireLit = false }: { fromBoard?: boolean; fireLit?: boolean } = {},
): {
  player: Player;
  becameReady: boolean;
} {
  // Untamed holds only Bjorn's own fury: a Warden wearing it keeps charging Face Theft.
  const furious = player.untamed > 0 && player.ability === "untamed";
  const held = !fromBoard && (furious || player.chargeHeld > 0 || fireLit);
  if (player.ability === null || isPassive(player.ability) || isAbilityReady(player) || held)
    return { player, becameReady: false };
  const charged = { ...player, abilityCharge: player.abilityCharge + 1 };
  return { player: charged, becameReady: isAbilityReady(charged) };
}

/** Charges `steps` times in the draft; the caller announces it (announceReady) after its own event. */
export function chargeInDraft(
  draft: Draft,
  playerId: PlayerId,
  steps = 1,
  options: { fromBoard?: boolean } = {},
): { gained: number; becameReady: boolean } {
  const before = playerIn(draft, playerId);
  let player = before;
  let becameReady = false;
  const fireLit = before.ability === "fireZone" && draft.scarletFlames.some((flame) => flame.owner === playerId);
  for (let step = 0; step < steps; step++) {
    const charged = chargeAbility(player, { ...options, fireLit });
    player = charged.player;
    becameReady ||= charged.becameReady;
  }
  updatePlayer(draft, playerId, () => ({ abilityCharge: player.abilityCharge }));
  return { gained: player.abilityCharge - before.abilityCharge, becameReady };
}

export function announceReady(draft: Draft, playerId: PlayerId): void {
  const { ability } = playerIn(draft, playerId);
  if (ability) draft.events.push({ type: "abilityReady", playerId, ability });
}

/** Ascension and the Divine Dawn fill the bar at once. */
export function fillAbility(draft: Draft, playerId: PlayerId): void {
  const { ability } = playerIn(draft, playerId);
  if (ability === null) return;
  updatePlayer(draft, playerId, () => ({ abilityCharge: abilityCycle(ability) }));
  draft.events.push({ type: "abilityReady", playerId, ability });
}
