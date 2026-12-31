import { getTile, nextTile, previousTile } from "./board";
import type { Board, RealmEntry, TileId } from "./types";

/** Stops at the finish tile (no bounce back). */
export function walkPath(board: Board, origin: TileId, steps: number, entry?: RealmEntry | null): TileId[] {
  return followPath(origin, steps, (tile) => nextTile(board, tile, entry));
}

/** Steps from origin forward until `target` (rifts on the way add steps); the board's end if target never comes. */
export function stepsTo(board: Board, origin: TileId, target: TileId, entry?: RealmEntry | null): number {
  let steps = 0;
  for (let tile: TileId | null = origin; tile !== null && tile !== target; steps++) tile = nextTile(board, tile, entry);
  return steps;
}

/** The way in to remember once put down on `tile`: none outside the realms. */
export function entryOn(board: Board, tile: TileId, entry: RealmEntry | null): RealmEntry | null {
  return getTile(board, tile).track ? entry : null;
}

export function pushPath(board: Board, origin: TileId, steps: number, entry?: RealmEntry | null): TileId[] {
  return followPath(origin, steps, (tile) => previousTile(board, tile, entry));
}

function followPath(origin: TileId, steps: number, step: (tile: TileId) => TileId | null): TileId[] {
  const path: TileId[] = [];
  let tile: TileId | null = origin;
  for (let taken = 0; taken < steps; taken++) {
    tile = step(tile);
    if (tile === null) break;
    path.push(tile);
  }
  return path;
}

/** The tiles after `from` along their own links (no realm exits), lazily: scans ahead stop once they've found enough. */
export function* tilesAhead(board: Board, from: TileId): Generator<TileId> {
  let tile = getTile(board, from).next;
  while (tile !== null) {
    yield tile;
    tile = getTile(board, tile).next;
  }
}
