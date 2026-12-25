import { isRival, rivalsOf } from "../../core/teams";
import { getTile } from "../../board/board";
import { walkPath, pushPath } from "../../board/paths";
import { playerIn, updatePlayer, type Draft } from "../../core/draft";
import { isUntouchable } from "../../core/playerStatus";
import type { TileId } from "../../board/types";
import type { PlayerId } from "../../core/state";

/** Glacial Seismic Punch: crystals in a row ahead of each opponent, how long they stand, and how far they throw. */
export const CRYSTAL_ROW = 5;
export const CRYSTAL_ROUNDS = 3;
export const CRYSTAL_PUSH = 10;

/** CRYSTAL_ROW crystals just ahead of every opponent on the main path (a tile with one already keeps it). */
export function raiseCrystals(draft: Draft, owner: PlayerId): void {
  const { board } = draft.state;
  const tiles = rivalsOf(draft.players, owner)
    .filter((player) => getTile(board, player.position).track === undefined)
    .flatMap((player) => walkPath(board, player.position, CRYSTAL_ROW))
    .filter((tile, index, all) => all.indexOf(tile) === index && tile !== board.finishTile);
  const fresh = tiles.filter((tile) => !draft.crystals.some((crystal) => crystal.tile === tile));
  draft.crystals = [
    ...draft.crystals.map((crystal) =>
      tiles.includes(crystal.tile) ? { ...crystal, roundsLeft: CRYSTAL_ROUNDS } : crystal,
    ),
    ...fresh.map((tile) => ({ tile, owner, roundsLeft: CRYSTAL_ROUNDS })),
  ];
  if (tiles.length > 0) draft.events.push({ type: "crystalsRaised", playerId: owner, tiles });
}

/** The walk up to and onto the first crystal it meets (not its owner's, not for the armoured); null crystal when none. */
export function cutAtCrystal(
  draft: Draft,
  playerId: PlayerId,
  path: readonly TileId[],
): { path: TileId[]; crystal: TileId | null } {
  if (isUntouchable(playerIn(draft, playerId))) return { path: [...path], crystal: null };
  const index = path.findIndex((tile) =>
    draft.crystals.some((crystal) => crystal.tile === tile && isRival(draft.players, playerId, crystal.owner)),
  );
  if (index < 0) return { path: [...path], crystal: null };
  return { path: path.slice(0, index + 1), crystal: path[index] ?? null };
}

/** Thrown back off the crystal on `tile`, which shatters. */
export function shatterCrystal(draft: Draft, playerId: PlayerId, tile: TileId): void {
  const crystal = draft.crystals.find((candidate) => candidate.tile === tile);
  if (!crystal) return;
  draft.crystals = draft.crystals.filter((candidate) => candidate !== crystal);
  const path = pushPath(draft.state.board, tile, CRYSTAL_PUSH);
  draft.events.push({ type: "crystalShattered", playerId, owner: crystal.owner, tile, path });
  updatePlayer(draft, playerId, () => ({ position: path.at(-1) ?? tile }));
}

/** His turn starting: his crystals melt a round. */
export function meltCrystals(draft: Draft, owner: PlayerId): void {
  const mine = draft.crystals.filter((crystal) => crystal.owner === owner);
  if (mine.length === 0) return;
  const melted = mine.filter((crystal) => crystal.roundsLeft <= 1).map((crystal) => crystal.tile);
  draft.crystals = draft.crystals.flatMap((crystal) =>
    crystal.owner !== owner
      ? [crystal]
      : crystal.roundsLeft <= 1
        ? []
        : [{ ...crystal, roundsLeft: crystal.roundsLeft - 1 }],
  );
  if (melted.length > 0) draft.events.push({ type: "crystalsMelted", owner, tiles: melted });
}
