import { rivalsOf } from "../../core/teams";
import { chargeInDraft, announceReady } from "../../abilities/charge";
import { getTile } from "../../board/board";
import { loseEnergy, gainEnergy } from "../../core/energy";
import { handOverCards } from "../../cards/hand";
import { playerIn, updatePlayer, type Draft } from "../../core/draft";
import { shuffle } from "../../core/random";
import { isUntouchable } from "../../core/playerStatus";
import { advance } from "../../board/march";
import type { PlayerId } from "../../core/state";
import { ECLIPSE_TRAP_GAP, ghostTrap, plantSpecters, trapTilesAhead } from "./specters";
import { fade, isUnseen, patchWarden, shatterClone } from "./shadow";

/** Silent Step: the round unseen and the charge it gives, or the walk taken when already unseen. */
export const SILENT_STEP_ROUNDS = 1;
export const SILENT_STEP_CHARGE = 2;
export const SILENT_STEP_WALK = 3;
/** Faceless Eclipse: rounds unseen, and the cards and energy taken from each opponent. */
export const ECLIPSE_ROUNDS = 3;
export const ECLIPSE_CARDS = 2;
export const ECLIPSE_ENERGY = 2;

/** Silent Step: +SILENT_STEP_CHARGE on Face Theft, and a round unseen; already unseen, a silent walk instead. */
export function silentStep(draft: Draft, playerId: PlayerId): void {
  const { becameReady } = chargeInDraft(draft, playerId, SILENT_STEP_CHARGE);
  if (becameReady) announceReady(draft, playerId);
  if (isUnseen(playerIn(draft, playerId))) advance(draft, playerId, SILENT_STEP_WALK);
  else fade(draft, playerId, SILENT_STEP_ROUNDS);
}

/** Ghost Trap: two shadow traps ahead, further while unseen; setting them down disperses his clone. */
export function plantGhostTraps(draft: Draft, playerId: PlayerId): void {
  const hidden = isUnseen(playerIn(draft, playerId));
  shatterClone(draft, playerId, playerId);
  ghostTrap(draft, playerId, hidden);
}

/** Hollow Mirror: the next stolen ability he fires this turn stays in its slot. */
export function hollowMirror(draft: Draft, playerId: PlayerId): void {
  patchWarden(draft, playerId, () => ({ mirrored: true }));
  draft.events.push({ type: "mirrorArmed", playerId });
}

/** Faceless Eclipse: unseen, opponents drained of charge, cards and energy, an eclipse trap ahead of each. */
export function facelessEclipse(draft: Draft, playerId: PlayerId): void {
  shatterClone(draft, playerId, playerId);
  fade(draft, playerId, ECLIPSE_ROUNDS);
  const { board } = draft.state;
  const opponents = rivalsOf(draft.players, playerId).filter((player) => !isUntouchable(player));
  draft.events.push({ type: "eclipseFell", playerId, victims: opponents.map((opponent) => opponent.id) });
  for (const opponent of opponents) {
    updatePlayer(draft, opponent.id, () => ({ abilityCharge: 0 }));
    gainEnergy(draft, playerId, loseEnergy(draft, opponent.id, ECLIPSE_ENERGY));
    const robbable = playerIn(draft, opponent.id).hand.filter((card) => !card.scroll);
    const cards = shuffle(robbable, draft.random).slice(0, ECLIPSE_CARDS);
    handOverCards(draft, opponent.id, playerId, cards);
  }
  for (const opponent of opponents) {
    const current = playerIn(draft, opponent.id);
    if (getTile(board, current.position).track) continue;
    const [tile] = trapTilesAhead(draft, board, current.position, board.tiles.length, current.realmEntry).filter(
      (candidate) => candidate - current.position >= ECLIPSE_TRAP_GAP,
    );
    if (tile !== undefined) plantSpecters(draft, playerId, "eclipse", [tile]);
  }
}
