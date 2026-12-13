import { CARD_CATALOG } from "../../cards/catalog";
import { GameRuleError } from "../../core/errors";
import { playerIn, updatePlayer, type Draft } from "../../core/draft";
import { pushPath, walkPath } from "../../board/paths";
import { resolveLanding } from "../../board/landing";
import { resolveWard } from "../../board/harm";
import { advance } from "../themis/cards";
import type { Board, TileId } from "../../board/types";
import type { Player, PlayerId } from "../../core/state";
import { charm, charmedBy, CHARM_ROUNDS } from "./charm";
import type { CharmCause, DanceStep } from "./types";

/** Tiles each charmed one may be danced by the Crimson Ball, forward or back. */
export const BALL_REACH = 4;
/** The Grand Ball's reach (on its card), and the rounds it charms every opponent for. */
export const GRAND_BALL_REACH = CARD_CATALOG.grandBall.danceReach ?? BALL_REACH;
export const GRAND_BALL_ROUNDS = 5;

/** Each charmed one's steps, checked: within `reach`, whole, once each; the charmed left out stay put, others are ignored. */
export function validDance(
  draft: Draft,
  playerId: PlayerId,
  dance: readonly DanceStep[] | undefined,
  reach: number,
): DanceStep[] {
  const charmed = charmedBy(draft.players, playerId);
  const picked = new Map<PlayerId, number>();
  for (const { targetId, steps } of dance ?? []) {
    const fits = Number.isInteger(steps) && Math.abs(steps) <= reach;
    if (!fits || picked.has(targetId)) throw new GameRuleError("INVALID_DANCE");
    picked.set(targetId, steps);
  }
  return charmed.map((player) => ({ targetId: player.id, steps: picked.get(player.id) ?? 0 }));
}

/** The Crimson Ball: every charmed one walks their steps, then is left dizzy and charmed CHARM_ROUNDS longer. */
export function crimsonBall(draft: Draft, playerId: PlayerId, dance: readonly DanceStep[] | undefined): void {
  const steps = validDance(draft, playerId, dance, BALL_REACH);
  danceAll(draft, playerId, steps, false);
  for (const { targetId } of steps) {
    charm(draft, playerId, targetId, CHARM_ROUNDS, "ball");
    updatePlayer(draft, targetId, (player) => ({ charm: player.charm && { ...player.charm, dizzy: true } }));
  }
}

/** The Grand Ball: every opponent charmed GRAND_BALL_ROUNDS (wards keep it off), then danced up to GRAND_BALL_REACH. */
export function grandBall(draft: Draft, playerId: PlayerId, dance: readonly DanceStep[] | undefined): void {
  const cause: CharmCause = "grandBall";
  for (const player of draft.players) {
    if (player.id !== playerId) charm(draft, playerId, player.id, GRAND_BALL_ROUNDS, cause);
  }
  danceAll(draft, playerId, validDance(draft, playerId, dance, GRAND_BALL_REACH), true);
}

/** One after another, as Blind Justice walks them: no prompts, no extra turns, and stopping near her charms no more. */
function danceAll(draft: Draft, playerId: PlayerId, dance: readonly DanceStep[], grand: boolean): void {
  draft.events.push({ type: "crimsonBallDanced", playerId, dance, ...(grand && { grand }) });
  const extraTurn = draft.extraTurn;
  draft.charmPaused = true;
  for (const { targetId, steps } of dance) {
    if (steps === 0) continue;
    if (steps > 0) advance(draft, targetId, steps);
    else stepBack(draft, playerId, targetId, -steps);
    draft.extraTurn = extraTurn;
    const ward = draft.pendingWard;
    draft.pendingWard = null;
    if (ward) resolveWard(draft, targetId, ward.tile, ward.threat, false);
    draft.pendingGrace = null;
  }
  draft.charmPaused = false;
  draft.events.push({ type: "crimsonBallEnded", playerId });
}

/** Danced back: walked tile by tile, and the tile they stop on acts. */
function stepBack(draft: Draft, playerId: PlayerId, targetId: PlayerId, tiles: number): void {
  const { position, realmEntry } = playerIn(draft, targetId);
  const path = pushPath(draft.state.board, position, tiles, realmEntry);
  if (path.length === 0) return;
  draft.events.push({ type: "playerPushed", playerId: targetId, by: playerId, path });
  resolveLanding(draft, targetId, path.at(-1) ?? position);
}

/** The tiles `player` can be danced to within `reach`, each with its steps (0: stays put), back first. */
export function danceTiles(board: Board, player: Player, reach: number): { tile: TileId; steps: number }[] {
  const back = pushPath(board, player.position, reach, player.realmEntry).map((tile, index) => ({
    tile,
    steps: -(index + 1),
  }));
  const ahead = walkPath(board, player.position, reach, player.realmEntry).map((tile, index) => ({
    tile,
    steps: index + 1,
  }));
  return [...back.reverse(), { tile: player.position, steps: 0 }, ...ahead];
}
