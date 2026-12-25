import { randomId, randomItem } from "../core/random";
import { DIVINE_CARDS } from "./catalog";
import { giveCard } from "./hand";
import { MAX_ENERGY } from "../core/energy";
import { getTile, nextTile } from "../board/board";
import { resolveLanding } from "../board/landing";
import { isOutOfSight } from "../characters/warden/shadow";
import { moveTo, playerIn, updatePlayer, type Draft } from "../core/draft";
import { rivalsOf } from "../core/teams";
import type { Board, TileId } from "../board/types";
import type { Player, PlayerId } from "../core/state";

// The Last Hope, found in hell, and the cards that levels in the Organizador open.

/** Shooting Star: how far ahead the one it lands beside may be. */
export const STAR_REACH = 15;

/** Out of hell by the way they'd leave it on foot, on a full bar of energy and shielded; the tile there is left alone. */
export function climbOutOfHell(draft: Draft, playerId: PlayerId): void {
  const { board } = draft.state;
  const { position, realmEntry } = playerIn(draft, playerId);
  const last = board.tracks.find((track) => track.realm === "infernal")?.tiles.at(-1);
  const exit = last === undefined ? null : nextTile(board, last, realmEntry);
  if (exit === null) return;
  draft.events.push({ type: "cardTeleported", playerId, from: position, to: exit });
  moveTo(draft, playerId, exit);
  updatePlayer(draft, playerId, () => ({
    energy: MAX_ENERGY,
    shielded: true,
    skipTurns: 0,
    snowbound: null,
    chained: 0,
  }));
}

/** The tile of the first rival ahead on the main path, within reach and in sight (a decoy for its Warden); null with none. */
export function starTarget(
  { board, players }: { board: Board; players: readonly Player[] },
  me: Player,
): TileId | null {
  const onPath = (tile: TileId) => getTile(board, tile).role !== "track" && tile <= board.finishTile;
  if (!onPath(me.position)) return null;
  const ahead = rivalsOf(players, me.id)
    .filter((rival) => !isOutOfSight(rival))
    .map((rival) => rival.warden.clone ?? rival.position)
    .filter((tile) => onPath(tile) && tile > me.position && tile <= me.position + STAR_REACH);
  return ahead.length === 0 ? null : Math.min(...ahead);
}

/** Down onto the tile of the rival just ahead, which acts as on anyone stopping there. */
export function rideStar(draft: Draft, playerId: PlayerId): void {
  const me = playerIn(draft, playerId);
  const to = starTarget({ board: draft.state.board, players: draft.players }, me);
  if (to === null) return;
  draft.events.push({ type: "cardTeleported", playerId, from: me.position, to });
  resolveLanding(draft, playerId, to);
}

/** One of heaven's relics, drawn by lot. */
export function answerPrayer(draft: Draft, playerId: PlayerId): void {
  giveCard(draft, playerId, { uid: randomId(draft.random), cardId: randomItem(DIVINE_CARDS, draft.random) });
}
