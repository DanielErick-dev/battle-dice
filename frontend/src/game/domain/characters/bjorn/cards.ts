import { rivalsOf } from "../../core/teams";
import { walkPath, pushPath } from "../../board/paths";
import { gainEnergy } from "../../core/energy";
import { playerIn, updatePlayer, type Draft } from "../../core/draft";
import { isUntouchable } from "../../core/playerStatus";
import { advance } from "../../board/march";
import { raiseCrystals } from "./crystals";
import { unleash } from "./untamed";
import type { PlayerId } from "../../core/state";

/** Scent of Blood in the Snow: the dash, how far ahead it sniffs for prey, and the extra tiles when it finds some. */
export const SCENT_STEP = 3;
export const SCENT_RANGE = 8;
export const SCENT_EXTRA = 2;
/** Double Impact: his turn and the next. */
export const DOUBLE_IMPACT_TURNS = 2;
/** Unstoppable Avalanche: the dash, and the run and energy each one trampled adds. */
export const AVALANCHE_STEP = 6;
export const AVALANCHE_MOMENTUM = 3;
export const AVALANCHE_ENERGY = 1;
/** Hunt of the Glacial Alpha: the charge, its throw, how near his stop it also throws, and the debt it leaves. */
export const HUNT_STEP = 10;
export const HUNT_PUSH = 10;
export const HUNT_BLAST = 4;
export const HUNT_DEBT = 10;

/** Scent of Blood in the Snow: SCENT_STEP ahead, SCENT_EXTRA more with an opponent within SCENT_RANGE ahead. */
export function scentOfBlood(draft: Draft, playerId: PlayerId): void {
  const me = playerIn(draft, playerId);
  const ahead = new Set(walkPath(draft.state.board, me.position, SCENT_RANGE, me.realmEntry));
  const prey = rivalsOf(draft.players, playerId).some((player) => ahead.has(player.position));
  advance(draft, playerId, SCENT_STEP + (prey ? SCENT_EXTRA : 0));
}

export function doubleImpact(draft: Draft, playerId: PlayerId): void {
  updatePlayer(draft, playerId, () => ({ bjorn: { doubleImpact: DOUBLE_IMPACT_TURNS } }));
  draft.events.push({ type: "doubleImpactReady", playerId });
}

/** Unstoppable Avalanche: a dash that runs AVALANCHE_MOMENTUM further (and +1 energy) for every one it tramples. */
export function avalanche(draft: Draft, playerId: PlayerId): void {
  let run = AVALANCHE_STEP;
  // Each one trampled is thrown behind him, so the chain always ends.
  for (let leg = 0; run > 0 && leg <= draft.players.length; leg++) {
    const thrown = advance(draft, playerId, run);
    gainEnergy(draft, playerId, thrown.length * AVALANCHE_ENERGY);
    run = thrown.length * AVALANCHE_MOMENTUM;
  }
}

/** Hunt of the Glacial Alpha: Untamed, a throwing charge, crystals and a Glacial Weight (see regras.md). */
export function glacialHunt(draft: Draft, playerId: PlayerId): void {
  unleash(draft, playerId, playerIn(draft, playerId).untamed > 0);
  const hit = new Set(advance(draft, playerId, HUNT_STEP, HUNT_PUSH));
  const { board } = draft.state;
  const { position: stop, realmEntry } = playerIn(draft, playerId);
  const near = new Set([
    ...walkPath(board, stop, HUNT_BLAST, realmEntry),
    ...pushPath(board, stop, HUNT_BLAST, realmEntry),
  ]);
  for (const victim of rivalsOf(draft.players, playerId)) {
    if (hit.has(victim.id) || !near.has(victim.position) || isUntouchable(victim)) continue;
    const path = pushPath(board, victim.position, HUNT_PUSH, victim.realmEntry);
    draft.events.push({ type: "playerPushed", playerId: victim.id, by: playerId, path });
    updatePlayer(draft, victim.id, () => ({ position: path.at(-1) ?? victim.position }));
    hit.add(victim.id);
  }
  raiseCrystals(draft, playerId);
  for (const id of hit) {
    updatePlayer(draft, id, (player) => ({ moveDebt: player.moveDebt + HUNT_DEBT }));
    draft.events.push({ type: "moveDebtGained", playerId: id, by: playerId, debt: HUNT_DEBT });
  }
}

/** A roll paying towards the Glacial Weight first; returns what's left to walk. */
export function payDebt(draft: Draft, playerId: PlayerId, value: number): number {
  const { moveDebt } = playerIn(draft, playerId);
  if (moveDebt <= 0) return value;
  const absorbed = Math.min(moveDebt, value);
  updatePlayer(draft, playerId, () => ({ moveDebt: moveDebt - absorbed }));
  draft.events.push({ type: "moveDebtPaid", playerId, absorbed, left: moveDebt - absorbed });
  return value - absorbed;
}

/** His turn ending: Double Impact wears a turn. */
export function wearImpact(draft: Draft, playerId: PlayerId): void {
  const { bjorn } = playerIn(draft, playerId);
  if (bjorn.doubleImpact > 0)
    updatePlayer(draft, playerId, () => ({ bjorn: { doubleImpact: bjorn.doubleImpact - 1 } }));
}
