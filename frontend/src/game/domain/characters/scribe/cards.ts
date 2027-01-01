import { feedCondenser } from "../alchemist/condenser";
import { rivalsOf } from "../../core/teams";
import { announceReady, chargeInDraft } from "../../abilities/charge";
import { CARD_CATALOG } from "../../cards/catalog";
import { cardBlocker } from "../../cards/blocker";
import { cardTargets } from "../../cards/choice";
import { throwOnPile } from "../../cards/decks";
import { deliverCard } from "../../cards/play";
import { nextPortalAhead } from "../../cards/blocker";
import { harmTableOf } from "../../cards/exclusive";
import { gainEnergy } from "../../core/energy";
import { isUntouchable } from "../../core/playerStatus";
import { playerIn, updatePlayer, type Draft } from "../../core/draft";
import { pushPath } from "../../board/paths";
import { randomItem, shuffle } from "../../core/random";
import { DICE_SIDES, type DiceRoller } from "../../core/dice";
import { TIMED_BLESSINGS } from "../../board/blessings";
import { alchemyAimBlocker } from "../alchemist/cards";
import { JUDGMENT_PICKS } from "../seraphiel/cards";
import { exchangeSource } from "../tenzai/cards";
import { ELEMENTS } from "../tenzai/types";
import { leadingOpponent } from "../akane/cards";
import { aimedAtClone } from "../warden/shadow";
import { advance, moveOther } from "../../board/march";
import { answerLove } from "../enchantress/charm";
import { breakScroll, poisonCards } from "./contract";
import {
  addInk,
  CLAUSES,
  inkFromCard,
  INK_MAX,
  PROPHECY_CLAUSES,
  prophesy,
  surcharged,
  tallyCard,
  validClauses,
} from "./prophecy";
import type { CardInstance, PlayerId } from "../../core/state";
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
  // A card given back by the forced one (the Coin Flip's heads) isn't the Scribe's to play.
  const { freeCard } = draft;
  forcePlay(draft, targetId, card, rollDie);
  draft.freeCard = freeCard;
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
  const table = harmTableOf(draft);
  const targets = cardTargets(table, draft.players, playerId, card.cardId).filter(
    (candidate) => alchemyAimBlocker(table, player, candidate, card.cardId) === null,
  );
  const aims = definition.targetsOpponent || definition.targetsAlly;
  const target = aims ? (targets.length > 0 ? randomItem(targets, draft.random) : null) : null;
  draft.events.push({ type: "cardPlayed", playerId, card, targetId: target?.id ?? null, value: null, free: true });
  feedCondenser(draft, 1);
  inkFromCard(draft, playerId);
  tallyCard(draft, playerId);
  // Judged as if still in hand and paid for; what can't go off is only thrown away, though poison still bites.
  const free = { ...player, hand: [...player.hand, card], energy: Number.MAX_SAFE_INTEGER };
  const stuck = (definition.sacrifices ?? 0) > 0 || cardBlocker(table, free, card.cardId) !== null || (aims && !target);
  if (stuck && !card.poisoned) return;
  const value = definition.needsValue ? 1 + Math.floor(draft.random() * DICE_SIDES) : null;
  const portal = card.cardId === "mysticGate" ? nextPortalAhead(table, player.position, player.realmEntry) : null;
  const context = { targetId: target?.id ?? null, value, portal, rollDie, ...choicesAtRandom(draft, playerId, card) };
  moveOther(draft, playerId, () => deliverCard(draft, playerId, card, context));
}

/** What the card would have asked its player, left to chance. */
function choicesAtRandom(draft: Draft, playerId: PlayerId, { cardId }: CardInstance) {
  const { picksColour, clauses } = CARD_CATALOG[cardId];
  const elements = ELEMENTS.filter((element) => exchangeSource(draft.elementals, playerId, element) !== null);
  return {
    element: cardId === "elementalExchange" && elements.length > 0 ? randomItem(elements, draft.random) : null,
    clauses: clauses ? shuffle(CLAUSES, draft.random).slice(0, clauses) : undefined,
    blessings:
      cardId === "seraphJudgment" ? shuffle(TIMED_BLESSINGS, draft.random).slice(0, JUDGMENT_PICKS) : undefined,
    colour: picksColour ? randomItem(["red", "black"] as const, draft.random) : null,
  };
}

/** Final Judgment of the Living Grimoire: poison, a walk on it, full ink and a prophecy on the leader. */
export function finalGrimoire(draft: Draft, playerId: PlayerId, clauses: readonly Clause[] | undefined): void {
  const picked = validClauses(clauses, JUDGMENT_CLAUSES);
  const opponents = rivalsOf(draft.players, playerId).filter((rival) => !isUntouchable(rival));
  for (const opponent of opponents) poisonCards(draft, opponent.id, playerId, JUDGMENT_POISON);
  const cursed = rivalsOf(draft.players, playerId)
    .flatMap((player) => player.hand)
    .filter((card) => card.poisoned || card.scroll).length;
  gainEnergy(draft, playerId, cursed);
  const walk = Math.min(JUDGMENT_MAX_WALK, cursed * JUDGMENT_STEP);
  if (walk > 0) advance(draft, playerId, walk);

  updatePlayer(draft, playerId, () => ({ scribe: { ink: INK_MAX } }));
  draft.events.push({ type: "inkGained", playerId, ink: INK_MAX });
  const leader = leadingOpponent({ board: draft.state.board, players: draft.players }, playerId);
  if (aimedAtClone(draft, playerId, leader?.id)) return;
  const struck = leader ? answerLove(draft, playerId, leader.id, { cardId: "livingGrimoire" }) : null;
  if (struck !== null) prophesy(draft, playerId, struck, picked);
}
