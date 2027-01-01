import { isFrozen } from "../characters/fairy/winter";
import type { GameState } from "../core/state";
import type { TileId } from "./types";

/** What can lie over the board's tiles, as the state or the screen holds it. */
export type CoverTable = Pick<
  GameState,
  "board" | "blackFlames" | "scarletFlames" | "enchantedTiles" | "winter" | "voidScars"
> & { seals: readonly { tile: TileId }[] };

type Cover = "blackFire" | "scarletFire" | "snow" | "seal" | "mark";

/**
 * What is on top of `tile`, in the order it acts on whoever stops there (see resolveLanding): the rest of it doesn't
 * exist while that lasts, for a card looking for a trap or a portal either. Null on a bare tile.
 */
export function coverOf(table: CoverTable, tile: TileId): Cover | null {
  const lies = (list: readonly { tile: TileId }[]) => list.some((candidate) => candidate.tile === tile);
  if (lies(table.blackFlames)) return "blackFire";
  if (lies(table.scarletFlames)) return "scarletFire";
  if (lies(table.enchantedTiles) || isFrozen(table.winter, table.board.startTile, tile)) return "snow";
  if (lies(table.seals)) return "seal";
  return lies(table.voidScars) ? "mark" : null;
}

export function isCovered(table: CoverTable, tile: TileId): boolean {
  return coverOf(table, tile) !== null;
}

/** Snow settles over a seal or a mark, but not on fire nor on more snow. */
export function takesSnow(table: CoverTable, tile: TileId): boolean {
  const cover = coverOf(table, tile);
  return cover === null || cover === "seal" || cover === "mark";
}
