import { randomId, randomItem } from "../core/random";
import { DIVINE_CARDS } from "./catalog";
import { giveCard } from "./hand";
import { getTile } from "../board/board";
import { walkPath } from "../board/paths";
import { resolveLanding } from "../board/landing";
import { asSeen, isOutOfSight } from "../characters/warden/shadow";
import { playerIn, type Draft } from "../core/draft";
import { rivalsOf } from "../core/teams";
import type { Board, TileId } from "../board/types";
import type { Player, PlayerId } from "../core/state";

// The cards that levels in the Organizador open.

/** Shooting Star: how far ahead the one it lands beside may be. */
export const STAR_REACH = 15;

/** The tile of the first rival ahead on the main path, within reach and in sight (a decoy for its Warden); null with none. */
export function starTarget(
  { board, players }: { board: Board; players: readonly Player[] },
  me: Player,
): TileId | null {
  if (getTile(board, me.position).track) return null;
  const seen = rivalsOf(players, me.id)
    .filter((rival) => !isOutOfSight(rival))
    .map((rival) => asSeen(rival).position);
  return walkPath(board, me.position, STAR_REACH).find((tile) => seen.includes(tile)) ?? null;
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
