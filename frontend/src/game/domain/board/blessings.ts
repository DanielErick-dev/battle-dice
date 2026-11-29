import { getTile } from "./board";
import { updatePlayer, type Draft } from "../core/draft";
import type { Board, TileId, TimedBlessing } from "./types";
import type { Player, PlayerId } from "../core/state";

export const TIMED_BLESSINGS: readonly TimedBlessing[] = ["wings", "halo", "inspiration", "spring"];

/** Own turns, not counting the one it's received in. */
export const BLESSING_TURNS = 3;
export const WINGS_BONUS = 2;
export const SPRING_ENERGY = 1;

/** Blessings wait, untouched, until the player is back on the path. */
export function inHeaven(board: Board, position: TileId): boolean {
  return getTile(board, position).track?.realm === "celestial";
}

export function isBlessed(board: Board, player: Player, kind: TimedBlessing): boolean {
  return blessingCount(board, player, kind) > 0;
}

/** 1 while the blessing lasts: a second copy lengthens it instead of doubling it. */
export function blessingCount(board: Board, player: Player, kind: TimedBlessing): number {
  if (inHeaven(board, player.position)) return 0;
  return player.blessings.some((blessing) => blessing.kind === kind) ? 1 : 0;
}

export function grantBlessing(draft: Draft, playerId: PlayerId, kind: TimedBlessing): void {
  updatePlayer(draft, playerId, (player) => ({ blessings: addBlessing(player.blessings, kind) }));
}

/** One the player already has gains the new one's rounds, so each kind shows as a single counter. */
export function addBlessing(
  blessings: Player["blessings"],
  kind: TimedBlessing,
  turns: number = BLESSING_TURNS,
): Player["blessings"] {
  if (!blessings.some((blessing) => blessing.kind === kind))
    return [...blessings, { kind, turnsLeft: turns, fresh: true }];
  return blessings.map((blessing) =>
    blessing.kind === kind ? { ...blessing, turnsLeft: blessing.turnsLeft + turns } : blessing,
  );
}

/** As the player's turn ends; the one received this turn and anything in heaven don't wear. */
export function wearBlessings(board: Board, player: Player): Player["blessings"] {
  if (inHeaven(board, player.position)) return player.blessings;
  return player.blessings
    .map((blessing) =>
      blessing.fresh ? { ...blessing, fresh: false } : { ...blessing, turnsLeft: blessing.turnsLeft - 1 },
    )
    .filter((blessing) => blessing.turnsLeft > 0);
}
