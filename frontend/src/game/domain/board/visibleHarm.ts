import { isCovered, type CoverTable } from "./cover";
import { getTile } from "./board";
import type { GameState } from "../core/state";
import type { Threat, TileId } from "./types";

export type TrapTable = CoverTable & Pick<GameState, "players" | "destroyedTraps" | "pinnedTraps">;

/** A harm everyone can see on `tile`; hidden traps stay secret, spent or covered ones are gone. */
export function visibleHarm(table: Omit<TrapTable, "players">, tile: TileId): Threat | null {
  if (table.destroyedTraps.includes(tile) || table.pinnedTraps.includes(tile) || isCovered(table, tile)) return null;
  const { kind } = getTile(table.board, tile).effect;
  return kind === "trap" || kind === "curse" || kind === "skipTurn" ? kind : null;
}
