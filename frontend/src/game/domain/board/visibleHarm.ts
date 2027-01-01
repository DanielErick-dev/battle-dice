import { isFrozen } from "../characters/fairy/winter";
import { getTile } from "./board";
import type { GameState } from "../core/state";
import type { Threat, TileId } from "./types";

export type TrapTable = Pick<
  GameState,
  "board" | "players" | "destroyedTraps" | "pinnedTraps" | "enchantedTiles" | "blackFlames" | "scarletFlames" | "winter"
>;

/** A harm everyone can see on `tile`; hidden traps stay secret, spent or covered ones are gone. */
export function visibleHarm(table: Omit<TrapTable, "players">, tile: TileId): Threat | null {
  const covered =
    table.destroyedTraps.includes(tile) ||
    table.pinnedTraps.includes(tile) ||
    table.enchantedTiles.some((enchanted) => enchanted.tile === tile) ||
    table.blackFlames.some((flame) => flame.tile === tile) ||
    table.scarletFlames.some((flame) => flame.tile === tile) ||
    isFrozen(table.winter, table.board.startTile, tile);
  if (covered) return null;
  const { kind } = getTile(table.board, tile).effect;
  return kind === "trap" || kind === "curse" || kind === "skipTurn" ? kind : null;
}
