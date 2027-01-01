import { rivalsOf } from "../../core/teams";
import { getTile, pathReached } from "../../board/board";
import { randomId } from "../../core/random";
import { playerIn, updatePlayer, type Draft } from "../../core/draft";
import { isOffBoard } from "../../core/playerStatus";
import { isOutOfSight } from "../warden/shadow";
import type { Board } from "../../board/types";
import type { Player, PlayerId } from "../../core/state";
import type { Beast, BeastKind, MorwenState } from "./types";

export function isMorwen(player: Player): boolean {
  return player.ability === "beastCall";
}

export function newBeastId(draft: Draft): string {
  return randomId(draft.random);
}

export function beastsOf<K extends BeastKind>(
  beasts: readonly Beast[],
  owner: PlayerId,
  kind: K,
): Extract<Beast, { kind: K }>[] {
  return beasts.filter((beast): beast is Extract<Beast, { kind: K }> => beast.owner === owner && beast.kind === kind);
}

export function patchBeast<B extends Beast>(draft: Draft, beast: B, patch: Partial<B>): B {
  const next = { ...beast, ...patch };
  draft.beasts = draft.beasts.map((candidate) => (candidate.id === beast.id ? next : candidate));
  return next;
}

export function patchMorwen(draft: Draft, playerId: PlayerId, patch: Partial<MorwenState>): void {
  updatePlayer(draft, playerId, (player) => ({ morwen: { ...player.morwen, ...patch } }));
}

export function dismiss(draft: Draft, beast: Beast, how: { snapped?: true; burnt?: true } = {}): void {
  draft.beasts = draft.beasts.filter((candidate) => candidate.id !== beast.id);
  draft.events.push({
    type: "beastLeft",
    owner: beast.owner,
    beastId: beast.id,
    beast: beast.kind,
    ...how,
  });
}

/** Out on the main path, where the beasts live. */
export function onMainPath(board: Board, player: Player): boolean {
  return getTile(board, player.position).track === undefined;
}

export function progressOf(board: Board, player: Player): number {
  return pathReached(board, player.position, player.realmEntry);
}

/** Rivals a beast could go after, leader first: on the main path, in sight, not off the board. */
export function huntable(board: Board, players: readonly Player[], owner: PlayerId): Player[] {
  return rivalsOf(players, owner)
    .filter((player) => onMainPath(board, player) && !isOffBoard(player) && !isOutOfSight(player))
    .sort((a, b) => progressOf(board, b) - progressOf(board, a));
}

/** Under the Crimson Moon her beasts take no food. */
export function refusesFood(players: readonly Player[], beast: Beast): boolean {
  return (players.find((player) => player.id === beast.owner)?.morwen.moon ?? 0) > 0;
}

export function isOwnTurn(draft: Draft, playerId: PlayerId): boolean {
  return draft.players[draft.state.currentPlayerIndex]?.id === playerId;
}

export function askOmen(draft: Draft, omen: NonNullable<Draft["omen"]>): void {
  draft.omen = omen;
  draft.events.push({ type: "omenAsked", playerId: omen.playerId, omen });
}

export function positionOf(draft: Draft, playerId: PlayerId) {
  return playerIn(draft, playerId).position;
}
