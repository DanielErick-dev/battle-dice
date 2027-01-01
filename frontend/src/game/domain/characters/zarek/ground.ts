import { isRival } from "../../core/teams";
import { getTile } from "../../board/board";
import { inHellTrack, isSpellGround } from "../../board/tileGround";
import { isCovered, type CoverTable } from "../../board/cover";
import type { Draft } from "../../core/draft";
import type { Board, TileId } from "../../board/types";
import type { Player, PlayerId } from "../../core/state";

/** The board and the spells on it, as the state or the screen holds them. */
export type SpellBoard = CoverTable & {
  players: readonly Pick<Player, "id" | "team">[];
  seals: readonly { tile: TileId; owner: PlayerId }[];
  specters: readonly { tile: TileId; owner: PlayerId }[];
};

/** The draft's spells in the shape the ground queries take. */
export function draftView(draft: Draft): SpellBoard {
  return {
    board: draft.state.board,
    players: draft.players,
    blackFlames: draft.blackFlames,
    scarletFlames: draft.scarletFlames,
    enchantedTiles: draft.enchantedTiles,
    winter: draft.winter,
    seals: draft.seals,
    specters: draft.specters,
    voidScars: draft.voidScars,
  };
}

/** Main-path tiles (and rifts) a rift may open right after: anywhere short of the finish. */
function riftAnchors(board: Board): TileId[] {
  return board.tiles
    .filter(({ role, track, next }) => !track && next !== null && role !== "finish")
    .map(({ id }) => id);
}

/**
 * Regular main-path and hell tiles free of every spell and mark in plain sight, where a spell taken by the Void may
 * land. Refusing one over a hidden shadow trap would give the trap away.
 */
export function spellGround(state: SpellBoard): TileId[] {
  return state.board.tiles.filter((tile) => isSpellGround(tile) && !isCovered(state, tile.id)).map(({ id }) => id);
}

/** A rival's spell, on the main path or in hell, that the ready Void may absorb (heaven keeps none). */
export function seizableTiles(state: SpellBoard, owner: PlayerId): TileId[] {
  const others = <T extends { tile: TileId; owner: PlayerId }>(list: readonly T[]) =>
    list.filter((entry) => isRival(state.players, owner, entry.owner)).map(({ tile }) => tile);
  const iced = state.winter && isRival(state.players, owner, state.winter.owner) ? state.winter.iced : [];
  const spells = [
    ...others(state.blackFlames),
    ...others(state.enchantedTiles),
    ...iced,
    // The Warden's shadow traps stay unseen, so the Void can't reach for them.
    ...others(state.seals),
  ];
  return [...new Set(spells)].filter((tile) => isSpellGround(getTile(state.board, tile)));
}

/** Where a held harm may go: a rift after a main-path tile, or a mark on a free hell tile. */
export function harmGround(state: SpellBoard): TileId[] {
  // A track has no room for a new tile, so harms mark one there.
  const hell = state.board.tiles.filter((tile) => inHellTrack(tile) && !isCovered(state, tile.id));
  return [...riftAnchors(state.board), ...hell.map(({ id }) => id)];
}
