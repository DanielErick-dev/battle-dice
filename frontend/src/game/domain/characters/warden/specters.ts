import { isRival } from "../../core/teams";
import { chargeInDraft, announceReady } from "../../abilities/charge";
import { gainEnergy, loseEnergy } from "../../core/energy";
import { walkPath } from "../../board/paths";
import { handOverCards } from "../../cards/hand";
import { playerIn, updatePlayer, type Draft } from "../../core/draft";
import { randomItem, shuffle } from "../../core/random";
import { isPlainTile, sealedTiles } from "../scribe/seals";
import { isUntouchable, onColossus } from "../../core/playerStatus";
import { pickPockets } from "./pickpocket";
import type { SpecterKind } from "./types";
import type { Board, RealmEntry, TileId } from "../../board/types";
import type { PlayerId } from "../../core/state";

/** Ghost Trap: traps planted, how far ahead (further while unseen), and the energy each one robs. */
export const GHOST_TRAPS = 2;
export const GHOST_RANGE = 10;
export const GHOST_RANGE_HIDDEN = 15;
export const GHOST_ENERGY = 3;
/** Faceless Eclipse: its trap goes this many tiles ahead of each opponent. */
export const ECLIPSE_TRAP_GAP = 2;

/** Plain tiles ahead within `range` free of seals and shadow traps, nearest first. */
export function trapTilesAhead(
  draft: Pick<Draft, "seals" | "specters">,
  board: Board,
  from: TileId,
  range: number,
  entry: RealmEntry | null = null,
): TileId[] {
  const taken = new Set([...sealedTiles(draft.seals), ...draft.specters.map((specter) => specter.tile)]);
  return walkPath(board, from, range, entry).filter((tile) => !taken.has(tile) && isPlainTile(board, tile));
}

/** Plants `kind` traps on `tiles`; nothing happens with none to plant. */
export function plantSpecters(draft: Draft, owner: PlayerId, kind: SpecterKind, tiles: readonly TileId[]): void {
  if (tiles.length === 0) return;
  draft.specters = [...draft.specters, ...tiles.map((tile) => ({ tile, kind, owner }))];
  draft.events.push({ type: "spectersSummoned", playerId: owner, kind, tiles: [...tiles] });
}

/** Ghost Trap: GHOST_TRAPS on random plain tiles within range ahead. */
export function ghostTrap(draft: Draft, playerId: PlayerId, hidden: boolean): void {
  const { position, realmEntry } = playerIn(draft, playerId);
  const range = hidden ? GHOST_RANGE_HIDDEN : GHOST_RANGE;
  const free = trapTilesAhead(draft, draft.state.board, position, range, realmEntry);
  plantSpecters(draft, playerId, "shadow", shuffle(free, draft.random).slice(0, GHOST_TRAPS));
}

/** What a walk meets in the shadows: an unseen Warden robs whoever he passes, then rivals' traps on it go off. */
export function crossSpecters(draft: Draft, playerId: PlayerId, path: readonly TileId[]): void {
  pickPockets(draft, playerId, path);
  for (const tile of path) {
    const specter = draft.specters.find(
      (candidate) => candidate.tile === tile && isRival(draft.players, playerId, candidate.owner),
    );
    if (!specter) continue;
    // Spectral Armour turns the trap away; it stays.
    if (isUntouchable(playerIn(draft, playerId))) {
      draft.events.push({ type: "armourHeld", playerId, tile });
      continue;
    }
    if (onColossus(playerIn(draft, playerId))) {
      draft.events.push({ type: "trapBlocked", playerId, tile, ward: "colossus", hidden: false });
      continue;
    }
    draft.specters = draft.specters.filter((candidate) => candidate !== specter);
    strike(draft, playerId, specter.owner, specter.kind, tile);
  }
}

function strike(draft: Draft, playerId: PlayerId, owner: PlayerId, kind: SpecterKind, tile: TileId): void {
  if (kind === "eclipse") {
    updatePlayer(draft, playerId, (player) => ({ skipTurns: player.skipTurns + 1 }));
    const { gained, becameReady } = chargeInDraft(draft, owner, 1, { fromBoard: true });
    draft.events.push({ type: "specterStruck", playerId, owner, tile, kind, energyTaken: 0, chargeGained: gained });
    draft.events.push({ type: "skipTurnGained", playerId, tile, by: owner });
    if (becameReady) announceReady(draft, owner);
    return;
  }
  const energyTaken = loseEnergy(draft, playerId, GHOST_ENERGY);
  gainEnergy(draft, owner, energyTaken);
  draft.events.push({ type: "specterStruck", playerId, owner, tile, kind, energyTaken, chargeGained: 0 });
  const hand = playerIn(draft, playerId).hand.filter((card) => !card.scroll);
  if (hand.length > 0) handOverCards(draft, playerId, owner, [randomItem(hand, draft.random)]);
}
