import { getTile } from "@/game/domain/board/board";
import type { Board, TileId } from "@/game/domain/types";

const REALM = { celestial: "Céu", infernal: "Inferno" } as const;

/** "casa 12", or "casa 3 do Inferno": a realm's tiles have numbers of their own past the board's last. */
export function tileName(board: Board | null, id: TileId): string {
  if (!board || id <= board.finishTile) return `casa ${id}`;
  const { track } = getTile(board, id);
  return track ? `casa ${track.index + 1} do ${REALM[track.realm]}` : `casa ${id}`;
}
