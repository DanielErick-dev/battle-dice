import { HAND_LIMIT } from "../cards/hand";
import type { GameErrorCode } from "../core/errors";
import type { Player } from "../core/state";
import { isPassive, needsDiscardChoice } from "./ability";
import { isAbilityReady } from "./charge";
import { isBlackedOut } from "../characters/alva/systems";
import { STOLEN_SLOTS } from "../characters/warden/faceTheft";

/** Shared by the UI's button and the engine; charged again the same turn (Ascension), it can be reused. */
export function abilityBlocker(player: Player): GameErrorCode | null {
  if (player.ability === null) return "NO_ABILITY";
  // From the button the Void steals a spell on the board; its swallowing is offered by the board.
  if (player.ability === "silentVerdict" || isPassive(player.ability)) return "ABILITY_REACTIVE";
  if (isBlackedOut(player)) return "BLACKED_OUT";
  if (!isAbilityReady(player)) return "ABILITY_NOT_READY";
  if (needsDiscardChoice(player.ability) && player.discard.length === 0) return "EMPTY_DISCARD";
  if (needsDiscardChoice(player.ability) && player.hand.length >= HAND_LIMIT) return "HAND_FULL";
  if (player.ability === "faceTheft" && player.warden.stolen.length >= STOLEN_SLOTS) return "STOLEN_SLOTS_FULL";
  return null;
}
