import { isRival, rivalsOf } from "../../core/teams";
import { getTile } from "../../board/board";
import { isBlessed } from "../../board/blessings";
import { applyCurse, moveHiddenTrap, threatAt } from "../../board/harm";
import { HIDDEN_TRAP_PUSH } from "../../board/hiddenTraps";
import { pushPath } from "../../board/paths";
import { sameSpace } from "../../board/reach";
import { GameRuleError } from "../../core/errors";
import { aimWard, isOffBoard, isUntouchable } from "../../core/playerStatus";
import { moveTo, playerIn, updatePlayer, type Draft } from "../../core/draft";
import { isPositiveTile, corruptGift, tableOf } from "../alchemist/inversion";
import { isAkane, setAblaze } from "../akane/fire";
import { isAuric } from "../auric/tide";
import { freezeWhereTheyStand, snowOwner } from "../fairy/snow";
import { scorch } from "../kage/flames";
import { breakSeal } from "../scribe/seals";
import { aimedAtClone, isOutOfSight } from "../warden/shadow";
import { stepsBack } from "../zarek/void";
import type { Board, TileId, TrapCurse } from "../../board/types";
import type { Player, PlayerId } from "../../core/state";
import { askOmen, isMorwen, isOwnTurn, patchMorwen } from "./beasts";
import type { DollHarm } from "./types";

/** Uses of her ability before the doll is back. */
export const DOLL_RETURNS = 2;

/** What waits on `tile` for her: the harm, and whose it is (null for the board's own). */
interface Ground {
  harm: DollHarm;
  owner: PlayerId | null;
}

/** Hell and the way into it are never the doll's business. */
function dollGround(draft: Draft, playerId: PlayerId, tile: TileId): Ground | null {
  return getTile(draft.state.board, tile).track?.realm === "infernal" ? null : badGround(draft, playerId, tile);
}

/** What on `tile` would harm `playerId`, leaving out what couldn't touch them anyway. */
function badGround(draft: Draft, playerId: PlayerId, tile: TileId): Ground | null {
  const { board } = draft.state;
  const { effect, rift } = getTile(board, tile);
  const hostile = (harm: DollHarm, owner: PlayerId): Ground | null =>
    isRival(draft.players, playerId, owner) ? { harm, owner } : null;
  // In the order the tile itself would act (see resolveLanding): what covers it hides the rest.
  const black = draft.blackFlames.find((flame) => flame.tile === tile);
  if (black) return hostile("blackFire", black.owner);
  const scarlet = draft.scarletFlames.find((flame) => flame.tile === tile);
  if (scarlet) return hostile("scarletFire", scarlet.owner);
  const fairy = snowOwner(draft, tile);
  if (fairy) return hostile("snow", fairy);
  const seal = draft.seals.find((candidate) => candidate.tile === tile);
  if (seal && isRival(draft.players, playerId, seal.owner)) return { harm: "seal", owner: seal.owner };
  const scar = draft.voidScars.find((candidate) => candidate.tile === tile);
  if (scar) return hostile("scar", scar.owner);
  const { inversion } = draft;
  if (
    inversion &&
    isRival(draft.players, playerId, inversion.owner) &&
    effect.kind !== "portal" &&
    isPositiveTile(tableOf(draft), tile)
  )
    return { harm: "inverted", owner: inversion.owner };
  const threat = threatAt(draft, tile);
  if (rift && !isRival(draft.players, playerId, rift.owner)) return null;
  if (threat && threat !== "skipTurn")
    return isBlessed(board, playerIn(draft, playerId), "halo") ? null : { harm: threat, owner: rift?.owner ?? null };
  if (effect.kind === "skipTurn" && !draft.destroyedTraps.includes(tile))
    return { harm: "skipTurn", owner: rift?.owner ?? null };
  const auric = draft.floodedTiles.includes(tile) && rivalsOf(draft.players, playerId).find(isAuric);
  return auric && playerIn(draft, playerId).soakedBy === null ? { harm: "water", owner: auric.id } : null;
}

/** Whoever could be pinned: a rival in the same place, in sight and not inside a frog. */
function dollTargets(board: Board, players: readonly Player[], playerId: PlayerId): Player[] {
  const her = players.find((player) => player.id === playerId);
  if (!her) return [];
  return rivalsOf(players, playerId).filter(
    (player) => sameSpace(board, player.position, her.position) && !isOffBoard(player) && !isOutOfSight(player),
  );
}

/** Those worth picking: the harm's own side never feels it, and it isn't offered. */
function pinnable(draft: Draft, playerId: PlayerId, ground: Ground): Player[] {
  const targets = dollTargets(draft.state.board, draft.players, playerId);
  return targets.filter((target) => !isImmune(draft, target, ground));
}

/** Before anything on the tile acts on her: true when it is dealt with here. */
export function morwenLanding(draft: Draft, playerId: PlayerId, tile: TileId, asked: boolean): boolean {
  const her = playerIn(draft, playerId);
  if (her.morwen.moon > 0) return shrugOff(draft, playerId, tile, "moon", dollGround(draft, playerId, tile));
  if (asked || !isMorwen(her) || her.morwen.doll > 0 || !isOwnTurn(draft, playerId)) return false;
  const ground = dollGround(draft, playerId, tile);
  // Her armour turns away what the others do to her, not the board's own traps.
  if (ground?.owner && isUntouchable(her)) return false;
  const targetIds = ground ? pinnable(draft, playerId, ground).map(({ id }) => id) : [];
  if (!ground || targetIds.length === 0) return false;
  askOmen(draft, { kind: "doll", playerId, tile, harm: ground.harm, targetIds });
  return true;
}

/**
 * Under the Crimson Moon, or up on a Bone Colossus, neither a bad tile nor the way down to hell touches them; the good
 * ones still give. A hidden trap is stepped on all the same, and moves.
 */
export function shrugOff(
  draft: Draft,
  playerId: PlayerId,
  tile: TileId,
  ward: "moon" | "colossus",
  ground = badGround(draft, playerId, tile),
): boolean {
  // Water only soaks (which both keep off too): whatever else is on the tile goes on.
  if (!(ground && ground.harm !== "water") && !leadsToHell(draft, playerId, tile)) return false;
  const hidden = ground?.harm === "hiddenTrap";
  if (hidden) moveHiddenTrap(draft, tile);
  draft.events.push({ type: "trapBlocked", playerId, tile, ward, hidden });
  return true;
}

/** Hell's own portal, or heaven's turned against them by a rival Alchemist. */
function leadsToHell(draft: Draft, playerId: PlayerId, tile: TileId): boolean {
  const { effect } = getTile(draft.state.board, tile);
  if (effect.kind !== "portal" || !effect.realm) return false;
  const turned = draft.inversion !== null && isRival(draft.players, playerId, draft.inversion.owner);
  return effect.realm === "infernal" || turned;
}

/** The doll is spent either way; false when `targetId` was protected and the harm is still hers. */
export function pinDoll(draft: Draft, playerId: PlayerId, tile: TileId, targetId: PlayerId): boolean {
  const ground = dollGround(draft, playerId, tile);
  const target = ground && pinnable(draft, playerId, ground).find(({ id }) => id === targetId);
  if (!ground || !target) throw new GameRuleError("INVALID_TARGET");
  patchMorwen(draft, playerId, { doll: DOLL_RETURNS });
  // The decoy takes the pins and bursts: the harm goes with it.
  if (aimedAtClone(draft, playerId, targetId)) {
    if (ground.harm === "hiddenTrap") moveHiddenTrap(draft, tile);
    return true;
  }
  if (isSpared(draft, target, ground)) {
    draft.events.push({ type: "dollFailed", playerId, targetId, tile, harm: ground.harm });
    return false;
  }
  draft.events.push({ type: "dollStruck", playerId, targetId, tile, harm: ground.harm });
  suffer(draft, playerId, targetId, tile, ground);
  return true;
}

const SHIELD_STOPS: readonly DollHarm[] = ["trap", "hiddenTrap", "snow"];
const HALO_STOPS: readonly DollHarm[] = ["trap", "hiddenTrap", "curse"];

/** One's own element, or their team's. */
function isImmune(draft: Draft, target: Player, { harm, owner }: Ground): boolean {
  if (owner !== null && !isRival(draft.players, target.id, owner)) return true;
  if (harm === "scarletFire") return isAkane(target);
  return harm === "blackFire" && target.ability === "ocularAwakening";
}

/** Wards and the Arcane Shield (spent) keep the pins out. */
function isSpared(draft: Draft, target: Player, { harm }: Ground): boolean {
  if (aimWard(target)) return true;
  if (HALO_STOPS.includes(harm) && isBlessed(draft.state.board, target, "halo")) return true;
  if (!SHIELD_STOPS.includes(harm) || !target.shielded) return false;
  updatePlayer(draft, target.id, () => ({ shielded: false }));
  return true;
}

/** The harm of `tile`, measured from where the target stands. */
function suffer(draft: Draft, by: PlayerId, targetId: PlayerId, tile: TileId, { harm, owner }: Ground): void {
  const { board } = draft.state;
  const { effect, rift } = getTile(board, tile);
  const times = rift?.doubled ? 2 : 1;
  switch (harm) {
    case "trap":
      if (effect.kind !== "trap") return;
      throwBack(draft, by, targetId, stepsBack(board, tile, effect.to));
      if (effect.curse) curse(draft, targetId, effect.curse, times);
      return;
    case "hiddenTrap":
      moveHiddenTrap(draft, tile);
      throwBack(draft, by, targetId, HIDDEN_TRAP_PUSH);
      return;
    case "curse":
      if (effect.kind === "curse") curse(draft, targetId, effect.curse, times);
      return;
    case "skipTurn":
      holdBack(draft, by, targetId, times);
      return;
    case "scar": {
      const scar = draft.voidScars.find((candidate) => candidate.tile === tile);
      if (!scar) return;
      const scarred = scar.doubled ? 2 : 1;
      if (scar.harm.kind === "skipTurn") holdBack(draft, by, targetId, scarred);
      if (scar.harm.kind === "trap") throwBack(draft, by, targetId, scar.harm.back * scarred);
      if (scar.harm.kind !== "skipTurn" && scar.harm.curse) curse(draft, targetId, scar.harm.curse, scarred);
      return;
    }
    case "seal":
      breakSeal(draft, targetId, tile);
      return;
    case "snow":
      if (owner !== null) freezeWhereTheyStand(draft, targetId, owner, tile);
      return;
    case "blackFire":
      scorch(draft, targetId, tile);
      return;
    case "scarletFire":
      if (owner !== null) setAblaze(draft, targetId, owner);
      return;
    case "water":
      if (owner === null) return;
      updatePlayer(draft, targetId, () => ({ soakedBy: owner }));
      draft.events.push({ type: "playerSoaked", playerId: targetId, owner, tile: playerIn(draft, targetId).position });
      return;
    case "inverted":
      if (owner !== null) corruptGift(draft, targetId, tile, owner);
      return;
  }
}

function throwBack(draft: Draft, by: PlayerId, targetId: PlayerId, tiles: number): void {
  const { position, realmEntry } = playerIn(draft, targetId);
  const path = pushPath(draft.state.board, position, tiles, realmEntry);
  draft.events.push({ type: "playerPushed", playerId: targetId, by, path });
  moveTo(draft, targetId, path.at(-1) ?? position);
}

function curse(draft: Draft, targetId: PlayerId, kind: TrapCurse, times: number): void {
  for (let count = 0; count < times; count++) applyCurse(draft, targetId, kind);
}

function holdBack(draft: Draft, by: PlayerId, targetId: PlayerId, turns: number): void {
  const tile = playerIn(draft, targetId).position;
  draft.events.push({ type: "skipTurnGained", playerId: targetId, tile, by, ...(turns > 1 && { turns }) });
  updatePlayer(draft, targetId, (player) => ({ skipTurns: player.skipTurns + turns }));
}
