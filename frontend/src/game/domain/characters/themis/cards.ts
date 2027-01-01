import { isUntouchable } from "../../core/playerStatus";
import { isRival, rivalsOf } from "../../core/teams";
import type { DiceRoller } from "../../core/dice";
import { handOverCards, looseCards } from "../../cards/hand";
import { playerIn, updatePlayer, type Draft } from "../../core/draft";
import { advance, distanceBetween, moveOther } from "../../board/march";
import { markForJustice } from "./verdict";
import type { PlayerId } from "../../core/state";

/** Cards Confiscation takes from the target's hand. */
export const CONFISCATED_CARDS = 2;
/** Tiles everyone walks under Blind Justice. */
export const JUSTICE_MARCH = 4;
/** Blind Justice walks Themis herself twice as far as everyone else. */
export const JUSTICE_MARCH_OWN = 8;
/** The highest die an opponent can throw under the Containment Decree, for DECREE_ROLLS rolls. */
export const CONTAINED_DIE = 3;
export const DECREE_ROLLS = 3;
/** The Final Judgment: every JUDGMENT_SPAN tiles between them (rounded up) is one die of tiles for her. */
export const JUDGMENT_SPAN = 3;

/** A die as the Containment Decree lets it fall: 4–6 fold onto 1–3, so each face stays as likely. */
export function containedFace(face: number): number {
  return ((face - 1) % CONTAINED_DIE) + 1;
}

/** What she does to every rival at once passes by the protected. */
function openRivals(draft: Draft, playerId: PlayerId): PlayerId[] {
  return rivalsOf(draft.players, playerId).flatMap((rival) => (isUntouchable(rival) ? [] : [rival.id]));
}

/** Blind Justice: from Themis on, in turn order, everyone walks JUSTICE_MARCH tiles (she JUSTICE_MARCH_OWN) with no roll and no say. */
export function blindJustice(draft: Draft, playerId: PlayerId): void {
  const open = openRivals(draft, playerId);
  const ids = draft.players
    .map(({ id }) => id)
    .filter((id) => open.includes(id) || !isRival(draft.players, playerId, id));
  const first = ids.indexOf(playerId);
  const order = [...ids.slice(first), ...ids.slice(0, first)];
  draft.events.push({ type: "justiceMarched", playerId, tiles: JUSTICE_MARCH, own: JUSTICE_MARCH_OWN, order });
  for (const id of order) {
    if (id === playerId) {
      advance(draft, id, JUSTICE_MARCH_OWN);
      continue;
    }
    moveOther(draft, id, () => advance(draft, id, JUSTICE_MARCH));
  }
  // Back to her once everyone has walked (the camera followed each in turn).
  draft.events.push({ type: "justiceMarchEnded", playerId });
}

/** Confiscation: random cards of the target's straight into her hand (fewer if theirs is smaller). */
export function confiscate(draft: Draft, playerId: PlayerId, targetId: PlayerId): void {
  const pile = looseCards(playerIn(draft, targetId).hand);
  const taken = [];
  while (taken.length < CONFISCATED_CARDS && pile.length > 0) {
    taken.push(...pile.splice(Math.floor(draft.random() * pile.length), 1));
  }
  handOverCards(draft, targetId, playerId, taken);
}

/** The Mark of Justice card: every opponent one mark further. */
export function markEveryone(draft: Draft, playerId: PlayerId): void {
  for (const id of openRivals(draft, playerId)) markForJustice(draft, playerId, id);
}

/** The Containment Decree: on every opponent, longer if one was already running. */
export function issueDecree(draft: Draft, playerId: PlayerId): void {
  const targetIds = openRivals(draft, playerId);
  for (const id of targetIds) {
    updatePlayer(draft, id, (player) => ({ containedRolls: Math.max(player.containedRolls, DECREE_ROLLS) }));
  }
  draft.events.push({ type: "decreeIssued", playerId, targetIds, rolls: DECREE_ROLLS, cap: CONTAINED_DIE });
}

/** The Final Judgment: she walks ceil(distance / JUDGMENT_SPAN) × a Die of Justice; the target stays put. */
export function finalJudgment(draft: Draft, playerId: PlayerId, targetId: PlayerId, rollDie: DiceRoller): void {
  const distance = distanceBetween(draft.state.board, playerIn(draft, playerId), playerIn(draft, targetId));
  const die = rollDie();
  const tiles = Math.ceil(distance / JUDGMENT_SPAN) * die;
  draft.events.push({ type: "finalJudgment", playerId, targetId, distance, die, tiles });
  if (tiles > 0) advance(draft, playerId, tiles);
}
