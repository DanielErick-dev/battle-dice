import { rivalsOf } from "../../core/teams";
import { aimAbility } from "../../abilities/aim";
import type { AbilityId } from "../../abilities/ability";
import { GameRuleError, type GameErrorCode } from "../../core/errors";
import { playerIn, type Draft } from "../../core/draft";
import { hasStake } from "../jester/cardGamble";
import { isBlackedOut } from "../alva/systems";
import type { Player, PlayerId } from "../../core/state";
import { isOutOfSight, isWarden, patchWarden } from "./shadow";

/** How many stolen abilities he can hold at once. */
export const STOLEN_SLOTS = 2;

/** Abilities he can wear: fired on a target or power alone, not living on their owner's own state. */
const STEALABLE: ReadonlySet<AbilityId> = new Set<AbilityId>([
  "doubleCast",
  "fireZone",
  "seraphielBlessing",
  "hellsDrag",
  "abyssalDominion",
  "untamed",
  "timeWarp",
  "empPulse",
  "levitation",
  "grandInversion",
  "dormantFury",
  "arrowRain",
  "cardGamble",
]);

/** Those that put something on the board: wearing one disperses his Hollow Clone. */
const RESHAPES_BOARD: ReadonlySet<AbilityId> = new Set<AbilityId>([
  "fireZone",
  "abyssalDominion",
  "grandInversion",
  "arrowRain",
]);

export function isStealable(ability: AbilityId | null): ability is AbilityId {
  return ability !== null && STEALABLE.has(ability);
}

export function reshapesBoard(ability: AbilityId): boolean {
  return RESHAPES_BOARD.has(ability);
}

/** Opponents whose ability he could take now; one out of sight is no harder to rob. */
export function faceTargets(players: readonly Player[], playerId: PlayerId): Player[] {
  return rivalsOf(players, playerId).filter((player) => isStealable(player.ability) && !isOutOfSight(player));
}

/** Face Theft: the target's ability goes into a free slot, charged; a ward spends it for nothing. */
export function stealFace(draft: Draft, playerId: PlayerId, targetId: PlayerId | undefined): void {
  const target = faceTargets(draft.players, playerId).find((player) => player.id === targetId);
  if (!target?.ability) throw new GameRuleError("INVALID_TARGET");
  const ability = target.ability;
  const aim = aimAbility(draft, playerId, target, "faceTheft");
  // Turned by Themis, a borrowed face has nothing to give back: it only fails.
  if (!aim || aim.turned) return;
  patchWarden(draft, playerId, (warden) => ({ stolen: [...warden.stolen, ability] }));
  draft.events.push({ type: "faceStolen", playerId, targetId: target.id, ability });
}

/** Why the stolen ability in `slot` can't go off now. */
export function stolenBlocker(player: Player, slot: number, fuse: boolean): GameErrorCode | null {
  if (!isWarden(player)) return "NO_ABILITY";
  const { stolen, stoleThisTurn, mirrored } = player.warden;
  const ability = stolen[slot];
  if (ability === undefined) return "NO_STOLEN_ABILITY";
  if (isBlackedOut(player)) return "BLACKED_OUT";
  if (stoleThisTurn && !mirrored) return "STOLEN_ALREADY_USED";
  if (fuse && stolen.filter((held) => held === ability).length < 2) return "CANNOT_FUSE";
  if (ability === "cardGamble" && !hasStake(player)) return "NO_STAKE";
  return null;
}

/** Spends the slot (both alike when fused) unless the mirror is armed, which it spends instead. */
export function spendStolen(draft: Draft, playerId: PlayerId, slot: number, fuse: boolean): void {
  const { stolen, mirrored } = playerIn(draft, playerId).warden;
  const ability = stolen[slot];
  if (ability === undefined) throw new GameRuleError("NO_STOLEN_ABILITY");
  const kept = mirrored
    ? stolen
    : fuse
      ? stolen.filter((held) => held !== ability)
      : stolen.filter((_, index) => index !== slot);
  patchWarden(draft, playerId, () => ({ stolen: kept, mirrored: false, stoleThisTurn: true }));
  draft.events.push({ type: "stolenUsed", playerId, ability, fused: fuse, mirrored });
}
