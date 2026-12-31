import { rivalsOf } from "../../core/teams";
import { announceReady, chargeInDraft } from "../../abilities/charge";
import { getTile } from "../../board/board";
import { resolveLanding } from "../../board/landing";
import { pushPath, walkPath } from "../../board/paths";
import { playerIn, updatePlayer, type Draft } from "../../core/draft";
import { advance } from "../../board/march";
import type { Board, TileId } from "../../board/types";
import type { Player, PlayerId } from "../../core/state";
import {
  floodable,
  floodTiles,
  isSubmerged,
  leviathanLeap,
  LEVIATHAN_ROUNDS,
  patchAuric,
  pullInto,
  ride,
  surfTiles,
  swept,
  washSpells,
  whirlpool,
} from "./tide";

/** Purifying Undertow: tiles flooded ahead of his own, and the charge it gives. */
export const UNDERTOW_AHEAD = 2;
export const UNDERTOW_CHARGE = 2;
/** Reverse Current: rounds it runs. */
export const REVERSE_ROUNDS = 3;
/** Current Tunnel: how far ahead it reaches for water, and how far its whirlpool pulls. */
export const TUNNEL_RANGE = 30;
export const TUNNEL_WHIRLPOOL = 6;
/** Deluge: washed tiles turned to water, and the wave ridden in the Sunken Kingdom. */
export const DELUGE_FLOODS = 6;
export const DELUGE_RIDE = 7;

/** Purifying Undertow: his tile and the next two flood, and +UNDERTOW_CHARGE on Abyssal Dominion. */
export function purifyingUndertow(draft: Draft, playerId: PlayerId): void {
  const { position, realmEntry } = playerIn(draft, playerId);
  floodTiles(draft, playerId, [position, ...walkPath(draft.state.board, position, UNDERTOW_AHEAD, realmEntry)]);
  const { becameReady } = chargeInDraft(draft, playerId, UNDERTOW_CHARGE);
  if (becameReady) announceReady(draft, playerId);
}

export function reverseCurrent(draft: Draft, playerId: PlayerId): void {
  patchAuric(draft, playerId, (auric) => ({ reverseRounds: Math.max(auric.reverseRounds, REVERSE_ROUNDS) }));
  draft.events.push({ type: "currentReversed", playerId, rounds: REVERSE_ROUNDS });
}

/** The farthest flooded tile within TUNNEL_RANGE ahead, if he stands in the water. */
export function tunnelExit(table: { board: Board; floodedTiles: readonly TileId[] }, player: Player): TileId | null {
  if (!table.floodedTiles.includes(player.position)) return null;
  const ahead = walkPath(table.board, player.position, TUNNEL_RANGE, player.realmEntry);
  return ahead.findLast((tile) => table.floodedTiles.includes(tile)) ?? null;
}

/** Current Tunnel: under the water to the farthest flooded tile ahead, a surf on, and a whirlpool left behind. */
export function currentTunnel(draft: Draft, playerId: PlayerId): void {
  const player = playerIn(draft, playerId);
  const exit = tunnelExit({ board: draft.state.board, floodedTiles: draft.floodedTiles }, player);
  if (exit === null) return;
  const from = player.position;
  draft.events.push({ type: "tunnelDived", playerId, from, to: exit });
  updatePlayer(draft, playerId, () => ({ position: exit, realmEntry: null }));
  whirlpool(draft, playerId, from, TUNNEL_WHIRLPOOL);
  ride(draft, playerId, surfTiles(draft));
  resolveLanding(draft, playerId, playerIn(draft, playerId).position);
}

/** Deluge: opponents' spells washed off, the dry pulled into water, the Sea Dragon leaping (see regras.md). */
export function deluge(draft: Draft, playerId: PlayerId): void {
  const { board } = draft.state;
  const all = new Set(board.tiles.map((tile) => tile.id));
  const washed = washSpells(draft, playerId, all);
  draft.events.push({ type: "delugeCleansed", playerId, tiles: washed.tiles });
  const self = playerIn(draft, playerId);
  const nearHim = (tile: TileId) => Math.abs(tile - self.position);
  floodTiles(
    draft,
    playerId,
    washed.tiles
      .filter((tile) => floodable(board, tile))
      .sort((a, b) => nearHim(a) - nearHim(b))
      .slice(0, DELUGE_FLOODS),
  );

  for (const opponent of rivalsOf(draft.players, playerId)) {
    const water = nearestWater(draft, opponent);
    if (water === null || water === opponent.position) continue;
    if (swept(opponent)) pullInto(draft, playerId, water, [opponent.id]);
  }

  const wasAwake = playerIn(draft, playerId).auric.leviathan !== null;
  leviathanLeap(draft, playerId);
  if (!wasAwake) patchAuric(draft, playerId, () => ({ leviathan: LEVIATHAN_ROUNDS }));
  if (isSubmerged(draft)) advance(draft, playerId, DELUGE_RIDE);
}

/** The flooded tile nearest an opponent on the main path, either way; null if none or they are elsewhere. */
function nearestWater(draft: Draft, player: Player): TileId | null {
  const { board } = draft.state;
  if (getTile(board, player.position).track) return null;
  if (draft.floodedTiles.includes(player.position)) return player.position;
  const ahead = walkPath(board, player.position, board.tiles.length);
  const behind = pushPath(board, player.position, board.tiles.length);
  for (let step = 0; step < Math.max(ahead.length, behind.length); step++) {
    for (const tile of [ahead[step], behind[step]])
      if (tile !== undefined && draft.floodedTiles.includes(tile)) return tile;
  }
  return null;
}
