import { rivalsOf } from "../core/teams";
import { getTile } from "./board";
import { isOffBoard, isUntouchable } from "../core/playerStatus";
import type { Board, TileId } from "./types";
import type { Player, PlayerId } from "../core/state";

/** Both on the main path or in the same realm track: a realm is cut off from the board. */
export function sameSpace(board: Board, a: TileId, b: TileId): boolean {
  return (getTile(board, a).track?.portal ?? null) === (getTile(board, b).track?.portal ?? null);
}

/** Opponents in the same place who aren't untouchable. */
export function opponentsInReach(board: Board, players: readonly Player[], playerId: PlayerId): Player[] {
  return opponentsInSpace(board, players, playerId).filter((player) => !isUntouchable(player));
}

/** Untouchable ones included, but not whoever is off the board: aimed at them, an ability is thrown and turned away (see aimWard). */
export function opponentsInSpace(board: Board, players: readonly Player[], playerId: PlayerId): Player[] {
  const here = players.find((player) => player.id === playerId)?.position;
  if (here === undefined) return [];
  return rivalsOf(players, playerId).filter((player) => !isOffBoard(player) && sameSpace(board, player.position, here));
}
