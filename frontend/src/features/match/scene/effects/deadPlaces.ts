/** Where the Necromancer's souls and skeletons stand: on their tile, off to the far side of the road. */
import type { Soul, Undead } from "@/game/domain/characters/necromancer/types";
import type { Board, Player, PlayerId, TileId } from "@/game/domain/types";
import { TILE_HEIGHT, type BoardLayout, type Vec3 } from "@/features/shared/board/boardLayout";
import { besideRoad } from "./morwenPlaces";

/** Clear of a figure in the middle of the tile, still on the stones. */
const ASIDE = 1.05;
/** Several on one tile spread along it. */
const APART = 0.72;
const TOP = TILE_HEIGHT / 2;

function onTile(board: Board, layout: BoardLayout, tile: TileId, along: number): Vec3 {
  const [x, y, z] = besideRoad(board, layout, tile, ASIDE, along) ?? layout.position(tile);
  return [x, y + TOP, z];
}

/** 0, +1, -1, +2, -2…: the first in the middle, the rest on alternate sides of it. */
export function spread(place: number): number {
  const side = Math.ceil(place / 2);
  return place % 2 === 1 ? side : -side || 0;
}

export function deadStand(board: Board, layout: BoardLayout, undead: Undead, dead: readonly Undead[]): Vec3 {
  const place = dead.filter(({ tile }) => tile === undead.tile).findIndex(({ id }) => id === undead.id);
  return onTile(board, layout, undead.tile, spread(Math.max(0, place)) * APART);
}

export function soulStand(board: Board, layout: BoardLayout, soul: Soul): Vec3 {
  return onTile(board, layout, soul.tile, 0);
}

/** Who a skeleton looks at: a rival of its owner's on its tile, anyone else there otherwise. */
export function watchedBy(undead: Undead, players: readonly Player[]): PlayerId | null {
  const here = players.filter((player) => player.position === undead.tile && !player.swallowed && !player.voidBound);
  return (here.find(({ id }) => id !== undead.owner) ?? here[0])?.id ?? null;
}
