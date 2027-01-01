import { GameRuleError, type GameErrorCode } from "../../core/errors";
import { aimWard } from "../../core/playerStatus";
import { playerIn, moveTo, updatePlayer, type Draft } from "../../core/draft";
import { isRival, rivalsOf } from "../../core/teams";
import { isBlessed } from "../../board/blessings";
import { getTile } from "../../board/board";
import { pushPath, walkPath } from "../../board/paths";
import { strike } from "../../board/harm";
import { visibleHarm, type TrapTable } from "../../board/visibleHarm";
import { distanceBetween } from "../../board/march";
import { weedOut } from "../vinicius/weeding";
import { isOutOfSight } from "../warden/shadow";
import type { TileId } from "../../board/types";
import type { CardId } from "../../cards/catalog";
import type { Player, PlayerId } from "../../core/state";
import { deadOf, leaveWebs, onMainPath, patchNecromancer, progressOf, REBIRTH_REACH, type DeadTable } from "./dead";
import type { Undead } from "./types";

export const PLAGUE_REACH = 10;
export const COLOSSUS_DEAD = 3;
export const COLOSSUS_ROUNDS = 3;
export const NIGHT_ROUNDS = 3;

/** Rivals the Plague Breath gets to. */
export function breathTargets({ board, players }: Pick<DeadTable, "board" | "players">, player: Player): Player[] {
  if (!onMainPath(board, player.position)) return [];
  return rivalsOf(players, player.id).filter(
    (rival) => onMainPath(board, rival.position) && distanceBetween(board, player, rival) <= PLAGUE_REACH,
  );
}

/** The bodies he could wake up in now. */
export function swapBodies({ board, dead }: Pick<DeadTable, "board" | "dead">, player: Player): Undead[] {
  if (!onMainPath(board, player.position)) return [];
  const at = Math.floor(progressOf(board, player));
  return deadOf(dead, player.id).filter(({ tile }) => {
    const away = Math.abs(tile - at);
    return away > 0 && away <= REBIRTH_REACH;
  });
}

export function necromancerBlocker(table: DeadTable & TrapTable, player: Player, cardId: CardId): GameErrorCode | null {
  const count = deadOf(table.dead, player.id).length;
  switch (cardId) {
    case "plagueBreath":
      return breathTargets(table, player).length > 0 ? null : "NO_TARGET_NEAR";
    case "bodySwap":
      return swapBodies(table, player).length > 0 ? null : "NO_BODY_NEAR";
    case "graveHands":
      return graveVictims(table, player.id).length > 0 ? null : "NO_TRAP_TO_PULL_TO";
    case "boneColossus":
      if (player.necromancer.colossus > 0) return "COLOSSUS_ALREADY_UP";
      return count >= COLOSSUS_DEAD ? null : "NOT_ENOUGH_DEAD";
    case "nightOfTheDead":
      if (player.necromancer.night > 0) return "NIGHT_ALREADY_FALLEN";
      return count > 0 ? null : "NO_DEAD";
    default:
      return null;
  }
}

/** He gets up in one of his dead, and the body he leaves takes its place among them. */
export function swapBody(draft: Draft, playerId: PlayerId, deadId: string | undefined): void {
  const player = playerIn(draft, playerId);
  const bodies = swapBodies({ board: draft.state.board, dead: draft.dead }, player);
  const own = draft.players[draft.state.currentPlayerIndex]?.id === playerId;
  // Forced on him (the Cursed Hand), nobody picked.
  const body = own ? bodies.find(({ id }) => id === deadId) : bodies[0];
  if (!body) throw new GameRuleError("INVALID_BODY");
  const from = Math.floor(progressOf(draft.state.board, player));
  draft.dead = draft.dead.map((undead) => (undead.id === body.id ? { ...undead, tile: from, of: playerId } : undead));
  leaveWebs(draft, playerId);
  moveTo(draft, playerId, body.tile);
  draft.events.push({ type: "bodySwapped", playerId, deadId: body.id, from, to: body.tile });
}

/** Every rival the hands can hold, with the way to the nearest visible trap ahead of them, else the nearest behind. */
export function graveVictims(table: TrapTable, playerId: PlayerId): { rival: Player; path: TileId[] }[] {
  const { board, players } = table;
  return rivalsOf(players, playerId).flatMap((rival) => {
    if (!onMainPath(board, rival.position) || aimWard(rival) || isOutOfSight(rival)) return [];
    const isTrap = (tile: TileId) => {
      const { rift } = getTile(board, tile);
      return visibleHarm(table, tile) === "trap" && (!rift || isRival(players, rival.id, rift.owner));
    };
    const upTo = (way: TileId[]) => way.slice(0, way.findIndex(isTrap) + 1);
    const ahead = upTo(walkPath(board, rival.position, board.tiles.length));
    const path = ahead.length > 0 ? ahead : upTo(pushPath(board, rival.position, board.tiles.length));
    return path.length > 0 ? [{ rival, path }] : [];
  });
}

/** Hands of bone pull every rival on the main path to a trap; it goes off, but nobody gains ground by it. */
export function openGraves(draft: Draft, playerId: PlayerId): void {
  const { board } = draft.state;
  const held = graveVictims({ ...draft, board }, playerId).filter(
    ({ rival, path }) => !breaksFree(draft, rival.id, path.at(-1)!),
  );
  draft.events.push({
    type: "graveHandsRose",
    playerId,
    dragged: held.map(({ rival, path }) => ({ playerId: rival.id, path })),
  });
  for (const { rival, path } of held) {
    const trap = path.at(-1)!;
    moveTo(draft, rival.id, trap);
    strike(draft, rival.id, trap, "trap", rival.position);
  }
}

/** A shield is spent, a halo isn't, and Vinicius hoes the trap out: none of them leaves their tile. */
function breaksFree(draft: Draft, playerId: PlayerId, trap: TileId): boolean {
  const { shielded } = playerIn(draft, playerId);
  const halo = isBlessed(draft.state.board, playerIn(draft, playerId), "halo");
  if (!halo && !shielded) return weedOut(draft, playerId, trap, "trap");
  if (!halo) updatePlayer(draft, playerId, () => ({ shielded: false }));
  draft.events.push({ type: "trapBlocked", playerId, tile: trap, ward: halo ? "halo" : "shield", hidden: false });
  return true;
}

/** The three nearest him pile up into one. */
export function raiseColossus(draft: Draft, playerId: PlayerId): void {
  const at = progressOf(draft.state.board, playerIn(draft, playerId));
  const near = deadOf(draft.dead, playerId).sort((a, b) => Math.abs(a.tile - at) - Math.abs(b.tile - at));
  const ids = near.slice(0, COLOSSUS_DEAD).map(({ id }) => id);
  draft.dead = draft.dead.filter(({ id }) => !ids.includes(id));
  patchNecromancer(draft, playerId, { colossus: COLOSSUS_ROUNDS });
  draft.events.push({ type: "colossusRose", playerId, ids, rounds: COLOSSUS_ROUNDS });
}

export function callNight(draft: Draft, playerId: PlayerId): void {
  patchNecromancer(draft, playerId, { night: NIGHT_ROUNDS });
  draft.events.push({ type: "nightOfDeadFell", playerId, rounds: NIGHT_ROUNDS });
}
