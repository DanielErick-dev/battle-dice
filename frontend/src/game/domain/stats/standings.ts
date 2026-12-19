import { getTile, mainTileOf } from "../board/board";
import type { Board, RealmEntry, TileId } from "../board/types";
import type { PlayerId } from "../core/ids";

export interface Standing {
  playerId: PlayerId;
  /** 1 is the champion; players level on the path share a place. */
  place: number;
}

interface Runner {
  id: PlayerId;
  position: TileId;
  realmEntry: RealmEntry | null;
}

/** Everyone in finishing order: the winner, then whoever stood furthest along the path (seat order on a tie). */
export function standingsOf(board: Board, players: readonly Runner[], winnerId: PlayerId): Standing[] {
  const others = players
    .filter(({ id }) => id !== winnerId)
    .map(({ id, position, realmEntry }) => ({ id, reached: pathReached(board, position, realmEntry) }))
    .sort((a, b) => b.reached - a.reached);
  return [
    { playerId: winnerId, place: 1 },
    ...others.map(({ id, reached }) => ({
      playerId: id,
      place: 2 + others.filter((other) => other.reached > reached).length,
    })),
  ];
}

/** A rift's id comes after the whole path, so it counts as half a step past the tile it opened after. */
function pathReached(board: Board, position: TileId, entry: RealmEntry | null): number {
  const { rift } = getTile(board, position);
  return rift ? pathReached(board, rift.after, entry) + 0.5 : mainTileOf(board, position, entry);
}
