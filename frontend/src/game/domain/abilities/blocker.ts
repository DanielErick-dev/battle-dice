import { HAND_LIMIT } from "../cards/hand";
import type { GameErrorCode } from "../core/errors";
import type { Player } from "../core/state";
import type { Board } from "../board/types";
import { dragTargets } from "../characters/seraphiel/seraph";
import { hasStake } from "../characters/jester/cardGamble";
import { charmedBy } from "../characters/enchantress/charm";
import { isPassive, needsDiscardChoice } from "./ability";
import { isAbilityReady } from "./charge";
import { isBlackedOut } from "../characters/alva/systems";
import { STOLEN_SLOTS } from "../characters/warden/faceTheft";

import { beastCallBlocker } from "../characters/morwen/morwen";
import type { Beast } from "../characters/morwen/types";

/** Where the others stand, for abilities that need someone in reach. */
export interface AbilityReach {
  board: Board;
  players: readonly Player[];
  beasts: readonly Beast[];
}

/** Shared by the UI's button and the engine; charged again the same turn (Ascension), it can be reused. */
export function abilityBlocker(player: Player, reach?: AbilityReach): GameErrorCode | null {
  if (player.ability === null) return "NO_ABILITY";
  // From the button the Void steals a spell on the board; its swallowing is offered by the board.
  if (player.ability === "silentVerdict" || isPassive(player.ability)) return "ABILITY_REACTIVE";
  if (isBlackedOut(player)) return "BLACKED_OUT";
  if (!isAbilityReady(player)) return "ABILITY_NOT_READY";
  if (needsDiscardChoice(player.ability) && player.discard.length === 0) return "EMPTY_DISCARD";
  if (needsDiscardChoice(player.ability) && player.hand.length >= HAND_LIMIT) return "HAND_FULL";
  if (player.ability === "cardGamble" && !hasStake(player)) return "NO_STAKE";
  if (player.ability === "faceTheft" && player.warden.stolen.length >= STOLEN_SLOTS) return "STOLEN_SLOTS_FULL";
  if (player.ability === "crimsonBall" && reach && charmedBy(reach.players, player.id).length === 0) {
    return "NO_CHARMED";
  }
  if (player.ability === "beastCall" && reach) return beastCallBlocker(reach, player);
  if (player.ability === "hellsDrag" && reach && dragTargets(reach.board, reach.players, player.id).length === 0) {
    return "NO_DRAG_TARGET";
  }
  return null;
}
