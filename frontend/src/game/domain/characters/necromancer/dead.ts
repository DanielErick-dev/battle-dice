import { getTile, pathReached } from "../../board/board";
import { randomId } from "../../core/random";
import { playerIn, updatePlayer, type Draft } from "../../core/draft";
import { isRival } from "../../core/teams";
import type { GameErrorCode } from "../../core/errors";
import type { Board, TileId } from "../../board/types";
import type { GameState, Player, PlayerId } from "../../core/state";
import { dismiss } from "../morwen/beasts";
import { websOn } from "../morwen/spider";
import type { March, NecromancerState, Soul, Undead } from "./types";

export const MAX_DEAD = 6;
export const MAX_SOULS = 12;
/** Tiles the dead walk as their owner's turn starts, and under the Night of the Dead. */
export const DEAD_STEP = 3;
export const NIGHT_STEP = 8;
/** How far from his fall, or from his old body, he can get up in another. */
export const REBIRTH_REACH = 20;

export type DeadTable = Pick<GameState, "board" | "players" | "souls" | "dead">;

export function isNecromancer(player: Player): boolean {
  return player.ability === "raiseDead";
}

export function onMainPath(board: Board, tile: TileId): boolean {
  return getTile(board, tile).track === undefined;
}

/** How far along the main path someone is: inside a realm, the portal they took. */
export function progressOf(board: Board, { position, realmEntry }: Pick<Player, "position" | "realmEntry">): number {
  return pathReached(board, position, realmEntry);
}

/** The tiles from `from` (left out) to `to`; the dead keep to the main path's own, past any rift. */
export function wayTo(from: TileId, to: TileId): TileId[] {
  const step = Math.sign(to - from);
  return Array.from({ length: Math.abs(to - from) }, (_, index) => from + step * (index + 1));
}

export function deadOf(dead: readonly Undead[], owner: PlayerId): Undead[] {
  return dead.filter((undead) => undead.owner === owner);
}

export function patchNecromancer(draft: Draft, playerId: PlayerId, patch: Partial<NecromancerState>): void {
  updatePlayer(draft, playerId, (player) => ({ necromancer: { ...player.necromancer, ...patch } }));
}

/** Left only where a Necromancer could raise it, one to a tile: a second drifts to the nearest free one. */
export function releaseSoul(draft: Draft, of: PlayerId, fell: TileId): void {
  const { board } = draft.state;
  if (!onMainPath(board, fell)) return;
  if (!draft.players.some((player) => isNecromancer(player) && isRival(draft.players, player.id, of))) return;
  const free = (tile: TileId) =>
    tile >= board.startTile && tile < board.finishTile && !draft.souls.some((soul) => soul.tile === tile);
  const spot = Math.floor(pathReached(board, fell));
  const tile = [0, -1, 1, -2, 2, -3, 3].map((drift) => spot + drift).find(free);
  if (tile === undefined) return;
  draft.souls = [...draft.souls, { tile, of }].slice(-MAX_SOULS);
  draft.events.push({ type: "soulReleased", playerId: of, tile });
}

export function raiseBlocker(
  { board, souls }: Pick<DeadTable, "board" | "souls">,
  player: Player,
): GameErrorCode | null {
  return souls.length > 0 || onMainPath(board, player.position) ? null : "NO_SOULS";
}

/** Every soul on the board gets up, and one more at his feet; past the limit those furthest behind crumble. */
export function raiseDead(draft: Draft, playerId: PlayerId): void {
  const { board } = draft.state;
  const player = playerIn(draft, playerId);
  const tile = Math.floor(progressOf(board, player));
  const own: Soul[] = onMainPath(board, player.position) ? [{ tile, of: playerId }] : [];
  const risen = [...draft.souls, ...own].map((soul) => ({ ...soul, id: randomId(draft.random), owner: playerId }));
  draft.souls = [];
  draft.dead = [...draft.dead, ...risen];
  draft.events.push({ type: "deadRaised", playerId, dead: risen });
  const ranks = deadOf(draft.dead, playerId).sort((a, b) => b.tile - a.tile);
  crumble(draft, playerId, ranks.slice(MAX_DEAD));
}

export function crumble(draft: Draft, owner: PlayerId, dead: readonly Undead[]): void {
  if (dead.length === 0) return;
  const ids = dead.map(({ id }) => id);
  draft.dead = draft.dead.filter(({ id }) => !ids.includes(id));
  draft.events.push({ type: "deadCrumbled", owner, ids });
}

/** The dead walk ahead; whoever gets to the finish is dust. */
function march(draft: Draft, owner: PlayerId, steps: number): void {
  const { board } = draft.state;
  const walking = deadOf(draft.dead, owner);
  if (walking.length === 0) return;
  const marches: March[] = walking.map(({ id, tile }) => ({
    id,
    path: wayTo(tile, Math.min(board.finishTile, tile + steps)),
  }));
  const ends = new Map(marches.map(({ id, path }) => [id, path.at(-1)]));
  draft.dead = draft.dead.map((undead) => ({ ...undead, tile: ends.get(undead.id) ?? undead.tile }));
  draft.events.push({ type: "deadMarched", owner, marches });
  crumble(
    draft,
    owner,
    deadOf(draft.dead, owner).filter(({ tile }) => tile >= board.finishTile),
  );
}

/** `playerId`'s turn starts: his dead take their steps and the clocks of his cards run down. */
export function tickDead(draft: Draft, playerId: PlayerId): void {
  const { colossus, night } = playerIn(draft, playerId).necromancer;
  march(draft, playerId, night > 0 ? NIGHT_STEP : DEAD_STEP);
  if (colossus > 0) {
    patchNecromancer(draft, playerId, { colossus: colossus - 1 });
    if (colossus === 1) draft.events.push({ type: "colossusFell", playerId });
  }
  if (night === 0) return;
  patchNecromancer(draft, playerId, { night: night - 1 });
  if (night > 1) return;
  draft.events.push({ type: "nightOfDeadEnded", playerId });
  const [vanguard] = deadOf(draft.dead, playerId).sort((a, b) => b.tile - a.tile);
  const player = playerIn(draft, playerId);
  if (vanguard && vanguard.tile > progressOf(draft.state.board, player)) {
    rebirth(draft, playerId, vanguard, player.position);
  }
}

/** The spider's thread holds the body he leaves behind, not him: it snaps. */
export function leaveWebs(draft: Draft, playerId: PlayerId): void {
  for (const spider of websOn(draft.beasts, playerId)) dismiss(draft, spider, { snapped: true });
}

/** He leaves the body he had and gets up in `undead`'s; the tile does nothing. */
export function rebirth(draft: Draft, playerId: PlayerId, undead: Undead, from: TileId): void {
  draft.dead = draft.dead.filter(({ id }) => id !== undead.id);
  leaveWebs(draft, playerId);
  updatePlayer(draft, playerId, () => ({ position: undead.tile, realmEntry: null }));
  draft.events.push({ type: "necromancerReborn", playerId, deadId: undead.id, from, to: undead.tile });
}
