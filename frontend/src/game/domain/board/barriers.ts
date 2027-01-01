import { cutAtCrystal, shatterCrystal } from "../characters/bjorn/crystals";
import { cutAtFrog, meetFrog } from "../characters/morwen/frog";
import { clipAtWalls, hitWall } from "../characters/tenzai/elements";
import { playerIn, type Draft } from "../core/draft";
import { isOffBoard, onColossus } from "../core/playerStatus";
import type { PlayerId } from "../core/ids";
import type { Frog } from "../characters/morwen/types";
import type { StoneWall } from "../characters/tenzai/types";
import { breakLoose } from "./harm";
import type { TileId } from "./types";

/** Where a walk stops: at most one of the three barriers is set. */
export interface WalkCut {
  /** Short of a wall, but onto the crystal or into the frog's mouth. */
  path: TileId[];
  wall: StoneWall | null;
  crystal: TileId | null;
  frog: Frog | null;
  /** Steps left of the walk past `path`. */
  rest: number;
}

/** A forward walk cut at the nearest thing in its way; on the same tile a wall comes first, then a crystal, then a frog. */
export function cutWalk(draft: Draft, walkerId: PlayerId, path: readonly TileId[]): WalkCut {
  const open = clipAtWalls(draft, walkerId, path);
  const cut = (way: TileId[], barrier: Partial<WalkCut>): WalkCut => {
    return { path: way, wall: null, crystal: null, frog: null, rest: path.length - way.length, ...barrier };
  };
  // Too big for the frog's mouth, and it walks over the ice.
  if (onColossus(playerIn(draft, walkerId))) return cut(open.path, { wall: open.wall });
  const iced = cutAtCrystal(draft, walkerId, open.path);
  const mouth = cutAtFrog(draft, walkerId, iced.path);
  if (mouth.frog && (iced.crystal === null || mouth.path.length < iced.path.length)) {
    return cut(mouth.path, { frog: mouth.frog });
  }
  return iced.crystal === null ? cut(open.path, { wall: open.wall }) : cut(iced.path, { crystal: iced.crystal });
}

/** For a walk that ends in nothing (the tide, a bond, a stolen roll): it stops just short of whatever is in the way. */
export function clipWalk(draft: Draft, walkerId: PlayerId, path: readonly TileId[]): TileId[] {
  const cut = cutWalk(draft, walkerId, path);
  return stopsDead(cut) ? cut.path.slice(0, -1) : cut.path;
}

/**
 * A roll's walk: each wall eats what's left of it, up to its hp. Left with more than that, the wall crumbles and the
 * walk goes on. `walk(tiles)` emits the moves of each stretch; the cut returned has the whole path walked.
 */
export function breakThrough(
  draft: Draft,
  walkerId: PlayerId,
  path: readonly TileId[],
  walk: (tiles: readonly TileId[]) => void,
): WalkCut {
  const walked: TileId[] = [];
  let left = [...path];
  for (;;) {
    const cut = cutWalk(draft, walkerId, left);
    if (cut.path.length > 0) walk(cut.path);
    walked.push(...cut.path);
    if (!cut.wall) return { ...cut, path: walked };
    hitWall(draft, walkerId, cut.wall, Math.min(cut.rest, cut.wall.hp));
    if (cut.rest <= cut.wall.hp) return { ...cut, path: walked };
    // The steps spent on the wall come off the end: the walk resumes from right before it.
    left = left.slice(cut.path.length, left.length - cut.wall.hp);
  }
}

/** The walk ended on a crystal or in a frog: they have their say, not the tile. */
export function stopsDead({ crystal, frog }: WalkCut): boolean {
  return crystal !== null || frog !== null;
}

export function meetBarrier(draft: Draft, walkerId: PlayerId, { crystal, frog, rest }: WalkCut): void {
  if (crystal !== null) shatterCrystal(draft, walkerId, crystal);
  else if (frog) {
    meetFrog(draft, walkerId, frog, rest);
    if (isOffBoard(playerIn(draft, walkerId))) breakLoose(draft, walkerId);
  }
}
