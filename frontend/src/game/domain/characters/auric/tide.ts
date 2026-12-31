import { isRival, rivalsOf } from "../../core/teams";
import { announceReady, chargeInDraft } from "../../abilities/charge";
import { getTile, pathReached } from "../../board/board";
import { relocateHiddenTrap } from "../../board/hiddenTraps";
import { pushPath, walkPath } from "../../board/paths";
import { gainEnergy, loseEnergy } from "../../core/energy";
import { GameRuleError } from "../../core/errors";
import { moveTo, playerIn, updatePlayer, type Draft } from "../../core/draft";
import { isUntouchable } from "../../core/playerStatus";
import { drownScarlet } from "../akane/fire";
import { sealsWashed } from "../scribe/seals";
import { clipAtWalls } from "../tenzai/elements";
import type { Board, TileId } from "../../board/types";
import type { GameState, Player, PlayerId } from "../../core/state";
import type { AuricState } from "./types";

/** Abyssal Dominion: tiles flooded ahead, and how far its whirlpool reaches for the nearest opponent. */
export const DOMINION_TILES = 5;
export const WHIRLPOOL_REACH = 8;
/** Hydrodynamic Swim: tiles ridden per flooded stretch entered (more in the Sunken Kingdom). */
export const SURF_TILES = 3;
export const SUBMERGED_SURF_TILES = 4;
/** Flooded tiles on the board that raise the Sunken Kingdom. */
export const SUBMERGED_AT = 20;
/** What a soaked opponent's halved die costs them. */
export const TOLL_ENERGY = 1;
export const TOLL_CHARGE = 1;

export function isAuric(player: Player): boolean {
  return player.ability === "abyssalDominion";
}

export function isSubmerged(state: Pick<GameState, "floodedTiles">): boolean {
  return state.floodedTiles.length >= SUBMERGED_AT;
}

export function patchAuric(draft: Draft, playerId: PlayerId, patch: (auric: AuricState) => Partial<AuricState>) {
  updatePlayer(draft, playerId, (player) => ({ auric: { ...player.auric, ...patch(player.auric) } }));
}

/** Main-path tiles short of the finish; realm tracks stay dry. */
export function floodable(board: Board, tile: TileId): boolean {
  return !getTile(board, tile).track && tile !== board.finishTile;
}

/** Washes opponents' spells off `tiles` (never the board's traps); returns the tiles and how many went. */
export function washSpells(draft: Draft, by: PlayerId, tiles: ReadonlySet<TileId>): { tiles: TileId[]; count: number } {
  const foreign = (spell: { tile: TileId; owner: PlayerId }) =>
    tiles.has(spell.tile) && isRival(draft.players, by, spell.owner);
  const washed = [
    ...draft.blackFlames.filter(foreign),
    ...draft.scarletFlames.filter(foreign),
    ...draft.enchantedTiles.filter(foreign),
    ...draft.specters.filter(foreign),
    ...draft.seals.filter(foreign),
    ...draft.voidScars.filter(foreign),
  ].map((spell) => spell.tile);
  const pinned = draft.pinnedTraps.filter((tile) => tiles.has(tile));
  for (const tile of pinned) {
    if (!draft.hiddenTraps.includes(tile)) continue;
    // A freed hidden trap moves, as when walked past.
    draft.hiddenTraps = relocateHiddenTrap(draft.state.board, draft.hiddenTraps, tile, draft.random, [
      ...draft.destroyedTraps,
    ]);
  }
  draft.blackFlames = draft.blackFlames.filter((spell) => !foreign(spell));
  draft.enchantedTiles = draft.enchantedTiles.filter((spell) => !foreign(spell));
  draft.specters = draft.specters.filter((spell) => !foreign(spell));
  sealsWashed(draft, draft.seals.filter(foreign));
  draft.seals = draft.seals.filter((spell) => !foreign(spell));
  draft.voidScars = draft.voidScars.filter((spell) => !foreign(spell));
  draft.pinnedTraps = draft.pinnedTraps.filter((tile) => !tiles.has(tile));
  // Water beats Akane's fire: the tiles and anyone burning on them are put out.
  const scarlet = new Set(draft.scarletFlames.filter(foreign).map((flame) => flame.tile));
  if (scarlet.size > 0) drownScarlet(draft, by, scarlet);
  const all = [...washed, ...pinned];
  return { tiles: [...new Set(all)], count: all.length };
}

/** Floods `tiles` for good, washing opponents' spells off them; `rewarded`: +1 energy per spell washed. */
export function floodTiles(draft: Draft, playerId: PlayerId, tiles: readonly TileId[], rewarded = false): void {
  const { board } = draft.state;
  const reach = [...new Set(tiles.filter((tile) => floodable(board, tile)))];
  if (reach.length === 0) return;
  const cleansed = washSpells(draft, playerId, new Set(reach));
  const fresh = reach.filter((tile) => !draft.floodedTiles.includes(tile));
  draft.floodedTiles = [...draft.floodedTiles, ...fresh];
  const energy = rewarded ? gainEnergy(draft, playerId, cleansed.count) : 0;
  draft.events.push({ type: "tilesFlooded", playerId, tiles: reach, cleansed: cleansed.tiles, energy });
}

/** Opponents a whirlpool can take: not shielded by armour. */
export function swept(player: Player): boolean {
  return !isUntouchable(player);
}

/** Into the water on `tile`, and soaked there. */
export function pullInto(draft: Draft, owner: PlayerId, tile: TileId, victims: readonly PlayerId[]): void {
  if (victims.length === 0) return;
  draft.events.push({ type: "whirlpoolPulled", playerId: owner, tile, pulled: [...victims] });
  for (const victim of victims) {
    updatePlayer(draft, victim, () => ({ position: tile, realmEntry: null }));
    soak(draft, victim, tile);
  }
}

/** Opponents on the main path within `reach` tiles of `tile` either way, nearest first. */
function opponentsNear(draft: Draft, owner: PlayerId, tile: TileId, reach: number): Player[] {
  const { board } = draft.state;
  const ahead = walkPath(board, tile, reach);
  const behind = pushPath(board, tile, reach);
  const distance = (player: Player): number => {
    if (player.position === tile) return 0;
    const forward = ahead.indexOf(player.position);
    const back = behind.indexOf(player.position);
    const steps = [forward, back].filter((index) => index >= 0).map((index) => index + 1);
    return steps.length > 0 ? Math.min(...steps) : Infinity;
  };
  return rivalsOf(draft.players, owner)
    .filter((player) => swept(player) && distance(player) <= reach)
    .sort((a, b) => distance(a) - distance(b));
}

/** Abyssal Dominion: the DOMINION_TILES ahead flood, and a whirlpool on the last pulls the nearest opponent in. */
export function abyssalDominion(draft: Draft, playerId: PlayerId): void {
  const { position, realmEntry } = playerIn(draft, playerId);
  const tiles = walkPath(draft.state.board, position, DOMINION_TILES, realmEntry);
  floodTiles(draft, playerId, tiles, true);
  const last = tiles.findLast((tile) => draft.floodedTiles.includes(tile));
  if (last === undefined) return;
  const [nearest] = opponentsNear(draft, playerId, last, WHIRLPOOL_REACH);
  if (nearest) pullInto(draft, playerId, last, [nearest.id]);
}

/** A whirlpool on `tile` pulling every opponent within `reach`. */
export function whirlpool(draft: Draft, playerId: PlayerId, tile: TileId, reach: number): void {
  const victims = opponentsNear(draft, playerId, tile, reach).filter((player) => player.position !== tile);
  pullInto(
    draft,
    playerId,
    tile,
    victims.map((player) => player.id),
  );
}

/** An Auric's opponent stopping in the water: their next die will be halved. */
export function soak(draft: Draft, playerId: PlayerId, tile: TileId): void {
  if (!draft.floodedTiles.includes(tile)) return;
  const player = playerIn(draft, playerId);
  const auric = rivalsOf(draft.players, playerId).find((other) => isAuric(other));
  if (!auric || player.soakedBy !== null || !swept(player)) return;
  updatePlayer(draft, playerId, () => ({ soakedBy: auric.id }));
  draft.events.push({ type: "playerSoaked", playerId, owner: auric.id, tile });
}

/** A soaked die: half (rounded down, at least 1). */
export function soakedRoll(value: number): number {
  return Math.max(1, Math.floor(value / 2));
}

/** After their halved die, the Auric who soaked them takes his toll. */
export function payTideToll(draft: Draft, playerId: PlayerId, owner: PlayerId): void {
  updatePlayer(draft, playerId, () => ({ soakedBy: null }));
  const energy = gainEnergy(draft, owner, loseEnergy(draft, playerId, TOLL_ENERGY));
  const { gained, becameReady } = chargeInDraft(draft, owner, TOLL_CHARGE, { fromBoard: true });
  draft.events.push({ type: "tideToll", playerId: owner, from: playerId, energy, charge: gained });
  if (becameReady) announceReady(draft, owner);
}

/** Reverse Current: an opponent rolling from the water walks back while one of their Aurics has it running. */
export function rollsBackward(draft: Draft, player: Player): boolean {
  if (!draft.floodedTiles.includes(player.position)) return false;
  return rivalsOf(draft.players, player.id).some((other) => isAuric(other) && other.auric.reverseRounds > 0);
}

/** Flooded stretches `path` enters (from dry land, or a gap) after leaving `from`. */
function stretchesEntered(flooded: readonly TileId[], from: TileId, path: readonly TileId[]): number {
  let entered = 0;
  let previous = from;
  for (const tile of path) {
    if (flooded.includes(tile) && !flooded.includes(previous)) entered++;
    previous = tile;
  }
  return entered;
}

/** Hydrodynamic Swim: past the walk, SURF_TILES more per flooded stretch it entered. Returns the extra tiles. */
export function surf(draft: Draft, playerId: PlayerId, from: TileId, path: readonly TileId[]): TileId[] {
  const player = playerIn(draft, playerId);
  if (!isAuric(player) || path.length === 0) return [];
  const stretches = stretchesEntered(draft.floodedTiles, from, path);
  return ride(draft, playerId, stretches * surfTiles(draft), path.at(-1));
}

export function surfTiles(draft: Pick<Draft, "floodedTiles">): number {
  return isSubmerged(draft) ? SUBMERGED_SURF_TILES : SURF_TILES;
}

/** Rides `tiles` further from `from` (where he stands by default); the caller resolves the landing. */
export function ride(draft: Draft, playerId: PlayerId, tiles: number, from?: TileId): TileId[] {
  if (tiles <= 0) return [];
  const player = playerIn(draft, playerId);
  const start = from ?? player.position;
  // The current can't carry him through a wall or onto someone's ice crystal: it stops just short.
  const free = clipAtWalls(draft, playerId, walkPath(draft.state.board, start, tiles, player.realmEntry)).path;
  const iced = free.findIndex((tile) =>
    draft.crystals.some((crystal) => crystal.tile === tile && isRival(draft.players, playerId, crystal.owner)),
  );
  const extra = iced < 0 ? free : free.slice(0, iced);
  if (extra.length === 0) return [];
  draft.events.push({ type: "tideSurfed", playerId, path: extra });
  moveTo(draft, playerId, extra.at(-1) ?? start);
  return extra;
}

/** His turn starts before the Sunken Kingdom's flood at will is back, like a charging ability. */
export const FLOOD_RECHARGE = 3;

/** The Sunken Kingdom: any tile on the board flooded at will, then it recharges for FLOOD_RECHARGE of his turns. */
export function floodAtWill(draft: Draft, playerId: PlayerId, tile: TileId): void {
  const player = playerIn(draft, playerId);
  if (!isAuric(player)) throw new GameRuleError("NO_ABILITY");
  if (!isSubmerged(draft)) throw new GameRuleError("NOT_SUBMERGED");
  if (player.auric.floodRecharge > 0) throw new GameRuleError("ALREADY_FLOODED");
  if (!floodable(draft.state.board, tile) || draft.floodedTiles.includes(tile))
    throw new GameRuleError("INVALID_FLOOD");
  patchAuric(draft, playerId, () => ({ floodRecharge: FLOOD_RECHARGE }));
  floodTiles(draft, playerId, [tile]);
}

/** His turn starting: the Reverse Current wears a round, the flood at will recharges, and the Sea Dragon may leap. */
export function tickTide(draft: Draft, playerId: PlayerId): void {
  const player = playerIn(draft, playerId);
  if (!isAuric(player)) return;
  const { leviathan } = player.auric;
  patchAuric(draft, playerId, (auric) => ({
    reverseRounds: Math.max(0, auric.reverseRounds - 1),
    floodRecharge: Math.max(0, auric.floodRecharge - 1),
    leviathan: leviathan === null ? null : leviathan - 1,
  }));
  if (leviathan !== null && leviathan - 1 <= 0) leviathanLeap(draft, playerId);
}

/** Sea Dragon: leaps every LEVIATHAN_ROUNDS of his turns once woken. */
export const LEVIATHAN_ROUNDS = 6;
export const LEVIATHAN_WAVE = 3;

/** The Sea Dragon leaps: every opponent not protected loses a turn, and the wave floods where the leader stands. */
export function leviathanLeap(draft: Draft, playerId: PlayerId): void {
  patchAuric(draft, playerId, () => ({ leviathan: LEVIATHAN_ROUNDS }));
  const { board } = draft.state;
  const opponents = rivalsOf(draft.players, playerId);
  const victims = opponents.filter((player) => !isUntouchable(player));
  const leader = opponents
    .filter((player) => !getTile(board, player.position).track)
    .sort((a, b) => pathReached(board, b.position, b.realmEntry) - pathReached(board, a.position, a.realmEntry))[0];
  const wave = leader ? [leader.position, ...walkPath(board, leader.position, LEVIATHAN_WAVE - 1)] : [];
  const tiles = wave.filter((tile) => floodable(board, tile));
  draft.events.push({ type: "leviathanLeapt", playerId, victims: victims.map((victim) => victim.id), tiles });
  for (const victim of victims) {
    updatePlayer(draft, victim.id, (player) => ({ skipTurns: player.skipTurns + 1 }));
    draft.events.push({ type: "skipTurnGained", playerId: victim.id, tile: victim.position, by: playerId });
  }
  floodTiles(draft, playerId, tiles);
}
