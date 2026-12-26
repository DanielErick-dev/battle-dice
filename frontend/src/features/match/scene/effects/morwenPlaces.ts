/** Where Morwen's beasts stand: beside the road, on the side away from the camera, so they never cover a tile. */
import { getTile } from "@/game/domain/board/board";
import type { Beast, Frog, Spider } from "@/game/domain/characters/morwen/types";
import type { Board, Player, PlayerId, TileId } from "@/game/domain/types";
import { TILE_HEIGHT, TILE_PITCH, type BoardLayout, type Vec3 } from "@/features/shared/board/boardLayout";
import { pathDirection } from "../token/tokenPlacement";

const WOLF_REACH = 2.1;
const SPIDER_REACH = 2.5;
/** The frog sits at the back of its tile, facing the road, so whoever walks past still shows. */
const FROG_REACH = 0.75;
const TOP = TILE_HEIGHT / 2;

/** Out of `tile` by `reach` across the road and `along` it; null on a realm's track, with nothing beside it but sea. */
export function besideRoad(board: Board, layout: BoardLayout, tile: TileId, reach: number, along = 0): Vec3 | null {
  if (getTile(board, tile).track) return null;
  const [x, y, z] = layout.position(tile);
  const [dx, , dz] = pathDirection(board, layout, tile);
  const length = Math.hypot(dx, dz) || 1;
  let [nx, nz] = [-dz / length, dx / length];
  // Away from the camera; where the road runs straight at it, out of the bend.
  const flip = Math.abs(nz) > 0.35 ? nz > 0 : nx * x < 0;
  if (flip) [nx, nz] = [-nx, -nz];
  return [x + nx * reach + (dx / length) * along, y, z + nz * reach + (dz / length) * along];
}

/** Wolves on the same prey sit in a row: the first right beside it, the rest each a place further back. */
export function wolfSeat(
  board: Board,
  layout: BoardLayout,
  prey: Player | undefined,
  beasts: readonly Beast[],
  id: string,
): Vec3 | null {
  if (!prey) return null;
  const pack = beasts.filter((beast) => beast.kind === "wolf" && beast.prey === prey.id);
  const place = Math.max(
    0,
    pack.findIndex((beast) => beast.id === id),
  );
  return besideRoad(board, layout, prey.position, WOLF_REACH, -place * TILE_PITCH);
}

/** Halfway between those it holds; a little ahead, clear of any wolf sat by one of them. */
export function spiderStand(
  board: Board,
  layout: BoardLayout,
  spider: Spider,
  players: readonly Player[],
  beasts: readonly Beast[],
): Vec3 | null {
  const tiles = webbed(spider, players)
    .map(({ position }) => position)
    .filter((tile) => !getTile(board, tile).track);
  if (tiles.length === 0) return null;
  const middle = Math.round(tiles.reduce((sum, tile) => sum + tile, 0) / tiles.length);
  const crowded = beasts.some(
    (beast) =>
      beast.kind === "wolf" && players.some(({ id, position }) => id === beast.prey && Math.abs(position - middle) < 2),
  );
  return besideRoad(board, layout, middle, SPIDER_REACH, crowded ? TILE_PITCH * 1.3 : 0);
}

/** Those the grown spider holds itself: the spiderling's catch hangs from the spiderling. */
export function webbed(spider: Spider, players: readonly Player[]): Player[] {
  const own = (id: PlayerId) => spider.targets.includes(id) && spider.cub?.target !== id;
  return players.filter(({ id }) => own(id));
}

export function frogSpot(board: Board, layout: BoardLayout, frog: Frog): { at: Vec3; heading: number } {
  const [x, y, z] = layout.position(frog.tile);
  const spot = besideRoad(board, layout, frog.tile, FROG_REACH) ?? [x, y, z];
  const [dx, , dz] = pathDirection(board, layout, frog.tile);
  const length = Math.hypot(dx, dz) || 1;
  // Turned to those coming down the road, and a little out over it.
  const facing: Vec3 = [-dx / length + (x - spot[0]) * 0.7, 0, -dz / length + (z - spot[2]) * 0.7];
  return { at: [spot[0], spot[1] + TOP, spot[2]], heading: Math.atan2(facing[0], facing[2]) };
}
