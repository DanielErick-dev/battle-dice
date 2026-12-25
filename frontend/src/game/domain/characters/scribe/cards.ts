import { announceReady, chargeInDraft } from "../../abilities/charge";
import { CARD_CATALOG } from "../../cards/catalog";
import { cardBlocker } from "../../cards/blocker";
import { cardTargets } from "../../cards/choice";
import { throwOnPile } from "../../cards/decks";
import { deliverCard } from "../../cards/play";
import { nextPortalAhead } from "../../cards/blocker";
import { harmTableOf } from "../../cards/exclusive";
import { gainEnergy } from "../../core/energy";
import { playerIn, updatePlayer, type Draft } from "../../core/draft";
import { pushPath } from "../../board/paths";
import { randomItem } from "../../core/random";
import { DICE_SIDES, type DiceRoller } from "../../core/dice";
import { mainTileOf } from "../../board/board";
import { advance } from "../themis/cards";
import { answerLove } from "../enchantress/charm";
import { breakScroll, poisonCards } from "./contract";
import {
  addInk,
  inkFromCard,
  INK_MAX,
  PROPHECY_CLAUSES,
  prophesy,
  surcharged,
  tallyCard,
  validClauses,
} from "./prophecy";
import type { CardInstance, Player, PlayerId } from "../../core/state";
import type { Clause } from "./types";

/** Self-Flagellation Ink: steps back, and the ink and charge it bleeds. */
export const FLAGELLATION_BACK = 2;
export const FLAGELLATION_INK = 2;
export const FLAGELLATION_CHARGE = 1;
/** Tampered Clause: clauses added to a prophecy already written, and stars off his own hand. */
export const TAMPERED_EXTRA = 2;
export const TAMPERED_DISCOUNT = 1;
/** Final Judgment: cards poisoned in each opponent's hand, the tiles per poisoned card or scroll (capped) and its prophecy's clauses. */
export const JUDGMENT_POISON = 2;
export const JUDGMENT_STEP = 2;
export const JUDGMENT_MAX_WALK = 8;
export const JUDGMENT_CLAUSES = 3;

/** Tiles lost to a card, their own price or `by`'s doing: the one they end on has no effect. */
export function stepBack(draft: Draft, playerId: PlayerId, tiles: number, by: PlayerId = playerId): void {
  const player = playerIn(draft, playerId);
  const path = pushPath(draft.state.board, player.position, tiles, player.realmEntry);
  if (path.length === 0) return;
  draft.events.push({ type: "playerPushed", playerId, by, path });
  updatePlayer(draft, playerId, () => ({ position: path.at(-1) ?? player.position }));
}

/** Self-Flagellation Ink: two tiles back, +2 Ink and +1 on the Poisoned Contract. */
export function selfFlagellation(draft: Draft, playerId: PlayerId): void {
  stepBack(draft, playerId, FLAGELLATION_BACK);
  addInk(draft, [playerId], FLAGELLATION_INK);
  const { becameReady } = chargeInDraft(draft, playerId, FLAGELLATION_CHARGE);
  if (becameReady) announceReady(draft, playerId);
}

/** Tampered Clause: two clauses more on a prophecy (his hand cheaper), or a fresh one for free. */
export function tamperedClause(
  draft: Draft,
  playerId: PlayerId,
  aimedId: PlayerId,
  clauses: readonly Clause[] | undefined,
): void {
  const targetId = answerLove(draft, playerId, aimedId, { cardId: "tamperedClause" });
  if (targetId === null) return;
  const target = playerIn(draft, targetId);
  const current = target.prophecy;
  if (current) {
    const extra = validClauses(clauses, TAMPERED_EXTRA).filter((clause) => !current.clauses.includes(clause));
    updatePlayer(draft, targetId, () => ({
      prophecy: { ...current, clauses: [...current.clauses, ...extra] },
    }));
    draft.events.push({
      type: "prophecyWritten",
      playerId,
      targetId,
      clauses: current.clauses.length + extra.length,
    });
    updatePlayer(draft, playerId, (player) => ({ hand: surcharged(player.hand, -TAMPERED_DISCOUNT) }));
    return;
  }
  prophesy(draft, playerId, targetId, validClauses(clauses, PROPHECY_CLAUSES));
}

/** Cursed Hand Spasm: the target plays a random card at once, for free (a scroll is torn). */
export function handSpasm(draft: Draft, playerId: PlayerId, targetId: PlayerId, rollDie: DiceRoller): void {
  const victim = playerIn(draft, targetId);
  if (victim.hand.length === 0) {
    draft.events.push({ type: "handSpasm", playerId, targetId, cardId: null });
    return;
  }
  const card = randomItem(victim.hand, draft.random);
  draft.events.push({ type: "handSpasm", playerId, targetId, cardId: card.cardId });
  if (card.scroll) {
    breakScroll(draft, targetId, card.uid, true);
    return;
  }
  forcePlay(draft, targetId, card, rollDie);
}

/** `card` leaves the hand as if played (counted for the ink and prophecies), and goes off if it can. */
function forcePlay(draft: Draft, playerId: PlayerId, card: CardInstance, rollDie: DiceRoller): void {
  updatePlayer(draft, playerId, (player) => ({
    hand: player.hand.filter((held) => held.uid !== card.uid),
    discard: throwOnPile(player.discard, [card]),
    graveyard: [...player.graveyard, card.uid],
  }));
  const player = playerIn(draft, playerId);
  const definition = CARD_CATALOG[card.cardId];
  const targets = cardTargets(harmTableOf(draft), draft.players, playerId, card.cardId);
  const target = definition.targetsOpponent ? (targets.length > 0 ? randomItem(targets, draft.random) : null) : null;
  draft.events.push({ type: "cardPlayed", playerId, card, targetId: target?.id ?? null, value: null });
  inkFromCard(draft, playerId);
  tallyCard(draft, playerId);
  // Judged as if still in hand and paid for; what can't go off is only thrown away, though poison still bites.
  const free = { ...player, hand: [...player.hand, card], energy: Number.MAX_SAFE_INTEGER };
  const stuck =
    (definition.sacrifices ?? 0) > 0 ||
    cardBlocker(harmTableOf(draft), free, card.cardId) !== null ||
    (definition.targetsOpponent && !target);
  if (stuck && !card.poisoned) return;
  const value = definition.needsValue ? 1 + Math.floor(draft.random() * DICE_SIDES) : null;
  const portal =
    card.cardId === "mysticGate" ? nextPortalAhead(harmTableOf(draft), player.position, player.realmEntry) : null;
  deliverCard(draft, playerId, card, { targetId: target?.id ?? null, value, portal, rollDie });
}

/** Final Judgment of the Living Grimoire: poison, a walk on it, full ink and a prophecy on the leader. */
export function finalGrimoire(draft: Draft, playerId: PlayerId, clauses: readonly Clause[] | undefined): void {
  const picked = validClauses(clauses, JUDGMENT_CLAUSES);
  const opponents = draft.players.filter((player) => player.id !== playerId);
  for (const opponent of opponents) poisonCards(draft, opponent.id, playerId, JUDGMENT_POISON);
  const cursed = draft.players
    .filter((player) => player.id !== playerId)
    .flatMap((player) => player.hand)
    .filter((card) => card.poisoned || card.scroll).length;
  gainEnergy(draft, playerId, cursed);
  const walk = Math.min(JUDGMENT_MAX_WALK, cursed * JUDGMENT_STEP);
  if (walk > 0) advance(draft, playerId, walk);

  updatePlayer(draft, playerId, () => ({ scribe: { ink: INK_MAX } }));
  draft.events.push({ type: "inkGained", playerId, ink: INK_MAX });
  const { board } = draft.state;
  const progress = (player: Player) => mainTileOf(board, player.position, player.realmEntry);
  const leader = [...draft.players.filter((player) => player.id !== playerId)].sort(
    (a, b) => progress(b) - progress(a),
  )[0];
  const struck = leader ? answerLove(draft, playerId, leader.id, { cardId: "livingGrimoire" }) : null;
  if (struck !== null) prophesy(draft, playerId, struck, picked);
}
