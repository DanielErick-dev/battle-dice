/** Where figures stand on the board and which way they face. */
import { getTile } from "@/game/domain/board/board";
import { isRival } from "@/game/domain/core/teams";
import type { Board, Player } from "@/game/domain/types";
import type { MatchView } from "../../model/matchView";
import { tileOffsetFor, TILE_SIZE, type BoardLayout, type Vec3 } from "@/features/shared/board/boardLayout";
import { LEVITATE_HEIGHT } from "@/features/characters/core/figure";
import { headingOf } from "./motion";

/** How far ahead of the one he trampled Bjorn stands to shove them, face to face. */
const SHOVE_GAP = TILE_SIZE * 0.45;

/** Before a rival frog's open mouth, instead of inside its body in the middle of the tile. */
const BEFORE_FROG = TILE_SIZE * 0.8;

/** Which way the path runs at a tile (towards the next one; into the finish on the last). */
export function pathDirection(board: Board, layout: BoardLayout, tile: number): Vec3 {
  const { next, previous } = getTile(board, tile);
  const [from, to] = next !== null ? [tile, next] : [previous ?? tile, tile];
  const [x1, , z1] = layout.position(from);
  const [x2, , z2] = layout.position(to);
  return [x2 - x1, 0, z2 - z1];
}

/** The angle round the vertical a figure faces when looking along `direction` (0 = +z). */
export function headingAlong(direction: Vec3): number {
  return headingOf(direction) ?? 0;
}

/** How far out to sea, past the trail's near end, Zarek's Void holds those it swallowed; and its radius. */
const POCKET_OFFSHORE = 7;
export const POCKET_RADIUS = TILE_SIZE * 1.6;

/** The middle of the Void's pocket, out at sea off the near shore. */
export function voidPocket(layout: BoardLayout): Vec3 {
  const nearZ = Math.max(...layout.trail.map(([, , z]) => z));
  return [0, 0, nearZ + POCKET_OFFSHORE];
}

/** Where a swallowed player floats in the Void's pocket: round its middle, each in their own place. */
function pocketSpot(player: Player, view: MatchView, layout: BoardLayout): Vec3 {
  const [x, y, z] = voidPocket(layout);
  const inside = view.players.filter((candidate) => candidate.voidBound);
  const angle = (inside.indexOf(player) / Math.max(1, inside.length)) * Math.PI * 2;
  const spread = inside.length > 1 ? POCKET_RADIUS * 0.5 : 0;
  return [x + Math.cos(angle) * spread, y, z + Math.sin(angle) * spread];
}

/** Where a player's figure is: on their tile (in the Void's pocket while swallowed), raised while they levitate. */
export function tokenPosition(view: MatchView, layout: BoardLayout, playerId: string): Vec3 {
  const player = view.players.find((candidate) => candidate.id === playerId);
  if (!player) return [0, 0, 0];
  if (player.voidBound) return pocketSpot(player, view, layout);
  const [x, y, z] = layout.position(player.position);
  return [x, y + (player.tenzai.converged > 0 ? LEVITATE_HEIGHT : 0), z];
}

/** Where a figure heads: its tile (shifted aside when shared), unless a trample places it. */
export function tokenTarget(player: Player, view: MatchView, board: Board, layout: BoardLayout): Vec3 {
  if (player.voidBound) return pocketSpot(player, view, layout);
  const trampled = trampleTarget(player.id, view, board, layout);
  if (trampled) return trampled;
  const [x, y, z] = layout.position(player.position);
  const [ax, , az] = pathDirection(board, layout, player.position);
  const [dx, , dz] = tileOffsetFor(player, view.players, [ax, az], player.position === board.startTile);
  if (facesFrog(player, view)) {
    const length = Math.hypot(ax, az) || 1;
    return [x + dx - (ax / length) * BEFORE_FROG, y, z + dz - (az / length) * BEFORE_FROG];
  }
  return [x + dx, y, z + dz];
}

/** Stopped on a rival frog's tile; whoever only walks past it doesn't break their stride. */
function facesFrog(player: Player, view: MatchView): boolean {
  if (view.walkEnd?.playerId === player.id && view.walkEnd.tile !== player.position) return false;
  return view.beasts.some(
    (beast) => beast.kind === "frog" && beast.tile === player.position && isRival(view.players, player.id, beast.owner),
  );
}

/**
 * A trample puts the one trampled mid-tile until they're sent flying, and Bjorn just ahead
 * of them along the path until he runs on.
 */
function trampleTarget(playerId: string, view: MatchView, board: Board, layout: BoardLayout): Vec3 | null {
  const trample = view.fx.trample;
  if (
    !trample ||
    trample.susanoo ||
    (playerId !== trample.by && (playerId !== trample.victim || trample.phase !== "shove"))
  )
    return null;
  const [x, y, z] = layout.position(trample.tile);
  if (playerId === trample.victim) return [x, y, z];
  const [dx, , dz] = pathDirection(board, layout, trample.tile);
  const length = Math.hypot(dx, dz) || 1;
  return [x + (dx / length) * SHOVE_GAP, y, z + (dz / length) * SHOVE_GAP];
}
