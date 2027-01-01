import type { GameErrorCode } from "../core/errors";
import type { GameState, Player } from "../core/state";
import { dragTargets } from "../characters/seraphiel/seraph";
import { hasStake } from "../characters/jester/cardGamble";
import { dancersOf } from "../characters/enchantress/charm";
import { isPassive } from "./ability";
import { isAbilityReady } from "./charge";
import { isBlackedOut } from "../characters/alva/systems";
import { STOLEN_SLOTS } from "../characters/warden/faceTheft";

import { beastCallBlocker } from "../characters/morwen/morwen";
import { raiseBlocker } from "../characters/necromancer/dead";

/** Where the others stand, for abilities that need someone in reach. */
export type AbilityReach = Pick<GameState, "board" | "players" | "beasts" | "souls" | "blackFlames" | "scarletFlames">;

/** Shared by the UI's button and the engine; charged again the same turn (Ascension), it can be reused. */
export function abilityBlocker(player: Player, reach?: AbilityReach): GameErrorCode | null {
  if (player.ability === null) return "NO_ABILITY";
  // From the button the Void steals a spell on the board; its swallowing is offered by the board.
  if (player.ability === "silentVerdict" || isPassive(player.ability)) return "ABILITY_REACTIVE";
  if (isBlackedOut(player)) return "BLACKED_OUT";
  if (!isAbilityReady(player)) return "ABILITY_NOT_READY";
  if (player.ability === "cardGamble" && !hasStake(player)) return "NO_STAKE";
  if (player.ability === "faceTheft" && player.warden.stolen.length >= STOLEN_SLOTS) return "STOLEN_SLOTS_FULL";
  if (player.ability === "crimsonBall" && reach && dancersOf(reach.players, player.id).length === 0) {
    return "NO_CHARMED";
  }
  if (player.ability === "beastCall" && reach) return beastCallBlocker(reach, player);
  if (player.ability === "raiseDead" && reach) return raiseBlocker(reach, player);
  if (player.ability === "hellsDrag" && reach && dragTargets(reach.board, reach.players, player.id).length === 0) {
    return "NO_DRAG_TARGET";
  }
  return null;
}
