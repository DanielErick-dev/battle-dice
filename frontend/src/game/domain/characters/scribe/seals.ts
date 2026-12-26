import { isRival } from "../../core/teams";
import { at } from "../../core/invariant";
import { HIDDEN } from "../../core/hidden";
import { getTile } from "../../board/board";
import { byDistanceFrom } from "../../board/tileGround";
import { gainEnergy } from "../../core/energy";
import { playerIn, updatePlayer, type Draft } from "../../core/draft";
import { pushPath, walkPath } from "../../board/paths";
import { shuffle } from "../../core/random";
import { isUntouchable } from "../../core/playerStatus";
import { poisonCards } from "./contract";
import { addInk } from "./prophecy";
import type { Seal, SealKind } from "./types";
import type { Board, TileEffect, TileId } from "../../board/types";
import type { PlayerId } from "../../core/state";

/** Blood and Ash Seals: how far ahead or behind they're written, and the Flesh seal's throw back. */
export const SEAL_RANGE = 12;
export const FLESH_PUSH = 5;
/** What the Ash seal's bluff pays its writer. */
export const ASH_INK = 2;
export const ASH_ENERGY = 1;

/** Plain regular tiles within SEAL_RANGE, the player's own included; nearest first. */
export function sealableTiles(board: Board, position: TileId, taken: readonly TileId[]): TileId[] {
  const near = [position, ...walkPath(board, position, SEAL_RANGE), ...pushPath(board, position, SEAL_RANGE)];
  return near
    .filter((tile, index) => near.indexOf(tile) === index && !taken.includes(tile))
    .filter((tile) => isPlainTile(board, tile))
    .sort(byDistanceFrom(position));
}

/** A regular tile with nothing on it but a boon: where seals and shadow traps may go. */
export function isPlainTile(board: Board, tile: TileId): boolean {
  const { role, effect } = getTile(board, tile);
  return role === "regular" && (effect.kind === "none" || isBoon(effect));
}

/** Energy and charge tiles only give, so they count as plain. */
function isBoon(effect: TileEffect): boolean {
  return effect.kind === "blessing" && (effect.blessing === "energy" || effect.blessing === "charge");
}

export function sealedTiles(seals: readonly Pick<Seal, "tile">[]): TileId[] {
  return seals.map((seal) => seal.tile);
}

/** Blood and Ash Seals: one of each on random plain tiles within SEAL_RANGE either way, never on his own tile. */
export function writeBloodSeals(draft: Draft, playerId: PlayerId): void {
  const { board } = draft.state;
  const { position } = playerIn(draft, playerId);
  const taken = [...sealedTiles(draft.seals), ...draft.specters.map((specter) => specter.tile), position];
  const tiles = shuffle(sealableTiles(board, position, taken), draft.random).slice(0, 2);
  if (tiles.length === 0) return;
  const kinds: SealKind[] = shuffle<SealKind>(["flesh", "ash"], draft.random);
  draft.seals = [...draft.seals, ...tiles.map((tile, index) => ({ tile, kind: at(kinds, index), owner: playerId }))];
  draft.events.push({ type: "sealsWritten", playerId, tiles });
}

/** True when a seal broke, so nothing else on the tile resolves; the writer's seals never touch his side. */
export function breakSeal(draft: Draft, playerId: PlayerId, tile: TileId): boolean {
  const seal = draft.seals.find((candidate) => candidate.tile === tile);
  if (!seal || !isRival(draft.players, playerId, seal.owner)) return false;
  // Spectral Armour turns the seal away; it stays, waiting for someone else.
  if (isUntouchable(playerIn(draft, playerId))) {
    draft.events.push({ type: "armourHeld", playerId, tile });
    return false;
  }
  draft.seals = draft.seals.filter((candidate) => candidate !== seal);
  const { owner, kind } = knownSeal(seal);
  draft.events.push({ type: "sealBroken", playerId, owner, tile, kind });
  if (kind === "ash") {
    payAsh(draft, owner);
    return true;
  }
  // From where they stand: Morwen's doll may have passed the seal on to someone elsewhere.
  const { position, realmEntry } = playerIn(draft, playerId);
  const path = pushPath(draft.state.board, position, FLESH_PUSH, realmEntry);
  draft.events.push({ type: "playerPushed", playerId, by: owner, path });
  updatePlayer(draft, playerId, () => ({ position: path.at(-1) ?? position }));
  poisonCards(draft, playerId, owner, 1);
  return true;
}

/** The Ash seal's bluff, called by a rival's step or washed away: its writer gains ink and energy. */
export function payAsh(draft: Draft, owner: PlayerId): void {
  addInk(draft, [owner], ASH_INK);
  gainEnergy(draft, owner, ASH_ENERGY);
}

/** Washed off the board: an Ash seal still pays its writer. */
export function sealsWashed(draft: Draft, seals: readonly Seal[]): void {
  for (const seal of seals) if (seal.kind === "ash") payAsh(draft, seal.owner);
}

type KnownSeal = Seal & { kind: SealKind };

/** The rules run on the full state; a HIDDEN kind only exists in a viewer's projection. */
function knownSeal(seal: Seal): KnownSeal {
  if (seal.kind === HIDDEN) throw new Error(`Seal on ${seal.tile} has no kind: rules ran on a projected state`);
  return { ...seal, kind: seal.kind };
}
