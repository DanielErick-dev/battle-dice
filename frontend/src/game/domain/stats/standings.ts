import { getTile, mainTileOf } from "../board/board";
import type { Board, RealmEntry, TileId } from "../board/types";
import { sameSide } from "../core/teams";
import type { PlayerId } from "../core/ids";
import type { Player } from "../core/state";

export interface Standing {
  playerId: PlayerId;
  /** 1 is the champion; players level on the path share a place, and so does a team. */
  place: number;
}

interface Runner extends Pick<Player, "id" | "position" | "realmEntry"> {
  /** Missing in matches saved before teams. */
  team?: number | null;
}

/**
 * Everyone in finishing order: the winner, then whoever stood furthest along the path (seat order on a tie). A team
 * shares one place, the winner's first and the others by their member furthest along.
 */
export function standingsOf(board: Board, players: readonly Runner[], winnerId: PlayerId): Standing[] {
  const runners = players.map((player) => ({
    ...player,
    team: player.team ?? null,
    reached: player.id === winnerId ? Infinity : pathReached(board, player.position, player.realmEntry),
  }));
  const sideReached = (side: (typeof runners)[number]) =>
    Math.max(...runners.filter((runner) => sameSide(side, runner)).map(({ reached }) => reached));
  const sides = runners.map((runner) => ({ ...runner, side: sideReached(runner) }));
  return sides
    .sort((a, b) => (a.side === b.side ? 0 : b.side - a.side) || (a.reached === b.reached ? 0 : b.reached - a.reached))
    .map(({ id, side }) => ({ playerId: id, place: 1 + teamsAhead(sides, side) }));
}

/** Teams (or lone players) that got further than `side`. */
function teamsAhead(sides: readonly { id: PlayerId; team: number | null; side: number }[], side: number): number {
  return new Set(sides.filter((other) => other.side > side).map(({ id, team }) => team ?? id)).size;
}

/** A rift's id comes after the whole path, so it counts as half a step past the tile it opened after. */
function pathReached(board: Board, position: TileId, entry: RealmEntry | null): number {
  const { rift } = getTile(board, position);
  return rift ? pathReached(board, rift.after, entry) + 0.5 : mainTileOf(board, position, entry);
}
