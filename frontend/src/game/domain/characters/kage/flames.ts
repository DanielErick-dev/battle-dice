import { isRival, rivalsOf } from "../../core/teams";
import { chargeAbility } from "../../abilities/charge";
import { GameRuleError } from "../../core/errors";
import { getTile } from "../../board/board";
import { byDistanceFrom, isRegularMainTile } from "../../board/tileGround";
import { frozenTiles } from "../fairy/winter";
import { playerIn, updatePlayer, type Draft } from "../../core/draft";
import { pushPath, walkPath } from "../../board/paths";
import { groundSpellsSpare, inSusanoo, isUntouchable } from "../../core/playerStatus";
import type { Board, TileId } from "../../board/types";
import type { PlayerId } from "../../core/state";

/** Eternal Flames: tiles lit, rounds they burn, scorches before one goes out. */
export const FLAME_TILES = 2;
export const FLAME_TURNS = 10;
export const FLAME_HITS = 2;
export const FLAME_ENERGY = 2;
export const FLAME_PUSH = 10;
/** Own turns, counting the one it's raised on. */
export const ARMOUR_TURNS = 3;
export const SUSANOO_PUSH = 1;

/** Any regular main-path tile not `taken` (burning, or frozen: winter beats fire), however far; nearest first. */
export function flammableTiles(board: Board, position: TileId, taken: readonly TileId[]): TileId[] {
  return board.tiles
    .filter((tile) => isRegularMainTile(tile) && !taken.includes(tile.id))
    .map(({ id }) => id)
    .sort(byDistanceFrom(position));
}

/** Up to FLAME_TILES picked tiles. */
export function lightFlames(draft: Draft, playerId: PlayerId, tiles: readonly TileId[]): void {
  const allowed = flammableTiles(draft.state.board, playerIn(draft, playerId).position, unburnableTiles(draft));
  if (
    tiles.length === 0 ||
    tiles.length > FLAME_TILES ||
    new Set(tiles).size !== tiles.length ||
    tiles.some((tile) => !allowed.includes(tile))
  ) {
    throw new GameRuleError("INVALID_FLAMES");
  }
  kindle(draft, playerId, tiles);
}

/** Tiles no new black fire can take: already burning (black or scarlet) or frozen. */
export function unburnableTiles(draft: Draft): TileId[] {
  return [
    ...draft.blackFlames.map((flame) => flame.tile),
    ...draft.scarletFlames.map((flame) => flame.tile),
    ...frozenTiles(draft.winter, draft.state.board.startTile),
  ];
}

/** Sets `tiles` on `owner`'s black fire, unchecked (callers pick them from flammableTiles). */
export function kindle(draft: Draft, owner: PlayerId, tiles: readonly TileId[]): void {
  if (tiles.length === 0) return;
  draft.blackFlames = [
    ...draft.blackFlames,
    ...tiles.map((tile) => ({ tile, owner, turnsLeft: FLAME_TURNS, burnsLeft: FLAME_HITS })),
  ];
  // Fire beats frost: the fairy's snow under it melts away for good.
  draft.enchantedTiles = draft.enchantedTiles.filter((enchanted) => !tiles.includes(enchanted.tile));
  draft.events.push({ type: "flamesLit", playerId: owner, tiles: [...tiles] });
}

export function raiseArmour(draft: Draft, playerId: PlayerId): void {
  updatePlayer(draft, playerId, ({ spectralArmour }) => ({ spectralArmour: Math.max(spectralArmour, ARMOUR_TURNS) }));
  draft.events.push({ type: "armourRaised", playerId, turns: ARMOUR_TURNS });
}

/** Only stopping on fire burns, never walking through it; the owner's own fire spares them. */
export function scorch(draft: Draft, playerId: PlayerId, tile: TileId): void {
  const flame = draft.blackFlames.find(
    (candidate) => candidate.tile === tile && isRival(draft.players, playerId, candidate.owner),
  );
  if (!flame) return;
  if (groundSpellsSpare(playerIn(draft, playerId))) {
    draft.events.push({ type: "levitatedOver", playerId, tile });
    return;
  }
  // Black fire is Kage Rubra's own element: even in Zarek's hands it never burns her.
  if (playerIn(draft, playerId).ability === "ocularAwakening") return;
  // Fire gets inside a Susanoo: it's the one armour it burns through.
  const victim = playerIn(draft, playerId);
  if (isUntouchable(victim) && !inSusanoo(victim)) {
    draft.events.push({ type: "armourHeld", playerId, tile: flame.tile });
    return;
  }
  // Each fire scorches FLAME_HITS times before it burns itself out.
  const burnsLeft = flame.burnsLeft - 1;
  draft.blackFlames = draft.blackFlames
    .map((candidate) => (candidate === flame ? { ...candidate, burnsLeft } : candidate))
    .filter((candidate) => candidate.burnsLeft > 0);
  const energyLost = Math.min(FLAME_ENERGY, playerIn(draft, playerId).energy);
  updatePlayer(draft, playerId, (player) => ({ energy: player.energy - energyLost }));
  // Every victim feeds the fire's owner: a turn of charge for their ability.
  const before = playerIn(draft, flame.owner);
  const { player: charged, becameReady } = chargeAbility(before);
  updatePlayer(draft, flame.owner, () => ({ abilityCharge: charged.abilityCharge }));
  draft.events.push({
    type: "flamesScorched",
    playerId,
    owner: flame.owner,
    tile: flame.tile,
    energyLost,
    charged: charged.abilityCharge > before.abilityCharge,
  });
  if (becameReady && charged.ability) {
    draft.events.push({ type: "abilityReady", playerId: flame.owner, ability: charged.ability });
  }
  const from = playerIn(draft, playerId).position;
  const pushed = pushPath(draft.state.board, from, FLAME_PUSH);
  draft.events.push({ type: "playerPushed", playerId, by: flame.owner, path: pushed });
  updatePlayer(draft, playerId, () => ({ position: pushed.at(-1) ?? from }));
  if (burnsLeft <= 0) draft.events.push({ type: "flamesFaded", owner: flame.owner, tiles: [flame.tile] });
}

/** One of `owner`'s turns is a whole round for their fires. */
export function burnDown(draft: Draft, owner: PlayerId): void {
  const lowered = draft.blackFlames.map((flame) =>
    flame.owner === owner ? { ...flame, turnsLeft: flame.turnsLeft - 1 } : flame,
  );
  const out = lowered.filter((flame) => flame.turnsLeft <= 0).map((flame) => flame.tile);
  draft.blackFlames = lowered.filter((flame) => flame.turnsLeft > 0);
  if (out.length > 0) draft.events.push({ type: "flamesFaded", owner, tiles: out });
}

/** Nothing on the tile they're thrown to happens to them; false when there's nowhere behind. */
export function repelledBySusanoo(draft: Draft, playerId: PlayerId, landed: TileId): boolean {
  const guardian = rivalsOf(draft.players, playerId).find((player) => player.position === landed && inSusanoo(player));
  if (!guardian) return false;
  const path = pushPath(draft.state.board, landed, SUSANOO_PUSH, playerIn(draft, playerId).realmEntry);
  const to = path.at(-1);
  if (to === undefined) return false;
  draft.events.push({ type: "susanooRepelled", playerId, by: guardian.id, tile: landed, to, ahead: false });
  updatePlayer(draft, playerId, () => ({ position: to }));
  return true;
}

/** Sweeps others ahead off the tile she stops on, never onto the finish; untouchable ones hold their ground. */
export function sweptBySusanoo(draft: Draft, playerId: PlayerId, landed: TileId): void {
  if (!inSusanoo(playerIn(draft, playerId))) return;
  const { board } = draft.state;
  for (const other of rivalsOf(draft.players, playerId)) {
    if (other.position !== landed || isUntouchable(other)) continue;
    const to = walkPath(board, landed, SUSANOO_PUSH, other.realmEntry).at(-1);
    if (to === undefined || getTile(board, to).role === "finish") continue;
    draft.events.push({ type: "susanooRepelled", playerId: other.id, by: playerId, tile: landed, to, ahead: true });
    updatePlayer(draft, other.id, () => ({ position: to }));
  }
}
