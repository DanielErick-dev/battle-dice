import { feedCondenser } from "../characters/alchemist/condenser";
import { playCard } from "../cards/play";
import { CARD_CATALOG } from "../cards/catalog";
import { GameRuleError } from "../core/errors";
import { throwOnPile } from "../cards/decks";
import { giveCard, sacrificeEnergy } from "../cards/hand";
import { playerIn, startDraft, updatePlayer } from "../core/draft";
import { giveToAlly } from "../cards/gift";
import { fuseCards } from "../cards/fusion";
import { purgeCorrupted } from "../characters/alva/systems";
import { breakScroll } from "../characters/scribe/contract";
import { writeProphecy } from "../characters/scribe/prophecy";
import { payBluff } from "../characters/jester/cards";
import { echoBlessing } from "../characters/seraphiel/cards";
import { assertCanAct, currentPlayer, KEEPS_TURN, pendingAnswer, resumeDraft, settle } from "./shared";
import type { CommandHandlers } from "./types";

export const cardCommands: CommandHandlers<
  | "playCard"
  | "discardCard"
  | "fuseCards"
  | "sacrificeEnergy"
  | "giveCard"
  | "purgeCorrupted"
  | "breakScroll"
  | "writeProphecy"
  | "echoBlessing"
  | "payBluff"
> = {
  echoBlessing: (state, { playerId, cardUid, blessing }, deps) => {
    assertCanAct(state, playerId);
    const draft = startDraft(state, deps.random);
    echoBlessing(draft, playerId, { cardUid, blessing });
    return settle(draft, playerId, KEEPS_TURN);
  },

  breakScroll: (state, { playerId, cardUid }, deps) => {
    assertCanAct(state, playerId);
    const draft = startDraft(state, deps.random);
    breakScroll(draft, playerId, cardUid);
    return settle(draft, playerId, KEEPS_TURN);
  },

  writeProphecy: (state, { playerId, targetId, clauses }, deps) => {
    assertCanAct(state, playerId);
    const draft = startDraft(state, deps.random);
    writeProphecy(draft, playerId, targetId, clauses);
    return settle(draft, playerId, KEEPS_TURN);
  },

  playCard: (state, command, deps) => {
    const { playerId, cardUid } = command;
    assertCanAct(state, playerId);
    const draft = startDraft(state, deps.random);
    const played = currentPlayer(state).hand.find((card) => card.uid === cardUid);
    playCard(draft, playerId, cardUid, command, deps.rollDice);

    const settled = settle(
      draft,
      playerId,
      draft.turnSpent ? { endsTurn: true, extraTurn: draft.extraTurn || state.bonusTurn } : KEEPS_TURN,
    );
    if (settled.state.turn !== state.turn) return settled;
    const bonusTurn = state.bonusTurn || draft.extraTurn;
    // The Borrowed Heart pays for the turn's card instead of being it; the Jester's heads gives it back.
    const free = draft.freeCard === true || (played !== undefined && CARD_CATALOG[played.cardId].free === true);
    const cardsPlayedThisTurn = state.cardsPlayedThisTurn + (free ? 0 : 1);
    return { ...settled, state: { ...settled.state, cardsPlayedThisTurn, bonusTurn } };
  },

  discardCard: (state, { playerId, cardUid }, deps) => {
    const pending = pendingAnswer(
      state,
      state.pendingDiscard,
      "NO_DISCARD_PENDING",
      (pending) => pending.playerId === playerId,
    );

    const draft = startDraft({ ...state, pendingDiscard: null }, deps.random);
    const candidates = [...playerIn(draft, playerId).hand, pending.drawn];
    const card = candidates.find((candidate) => candidate.uid === cardUid);
    if (!card) throw new GameRuleError("UNKNOWN_CARD");
    // A Sealed Scroll only leaves the hand sacrificed.
    if (card.scroll) throw new GameRuleError("SEALED_SCROLL");

    const hand = candidates.filter((candidate) => candidate.uid !== cardUid);
    updatePlayer(draft, playerId, (player) => ({ hand, discard: throwOnPile(player.discard, [card]) }));
    feedCondenser(draft, 1);
    draft.events.push({ type: "cardDiscarded", playerId, card, hand });
    // The next card waiting on a full hand comes in, asking for another discard if it still doesn't fit.
    for (const next of pending.queued) giveCard(draft, next.playerId, next.card);
    return settle(draft, currentPlayer(state).id, { endsTurn: pending.endsTurn, extraTurn: pending.extraTurn });
  },

  payBluff: (state, { playerId, cardUid }, deps) => {
    const pending = pendingAnswer(
      state,
      state.pendingBluff,
      "NO_BLUFF_PENDING",
      (bluff) => bluff.playerId === playerId,
    );
    const draft = resumeDraft({ ...state, pendingBluff: null }, pending, deps.random);
    payBluff(draft, pending, cardUid);
    return settle(draft, currentPlayer(state).id, { endsTurn: pending.endsTurn, extraTurn: pending.extraTurn });
  },

  sacrificeEnergy: (state, { playerId }, deps) => {
    assertCanAct(state, playerId);
    const draft = startDraft(state, deps.random);
    sacrificeEnergy(draft, playerId);
    return settle(draft, playerId, KEEPS_TURN);
  },

  giveCard: (state, { playerId, targetId, cardUid }, deps) => {
    assertCanAct(state, playerId);
    const draft = startDraft(state, deps.random);
    giveToAlly(draft, playerId, targetId, cardUid);
    const settled = settle(draft, playerId, KEEPS_TURN);
    return { ...settled, state: { ...settled.state, cardGivenThisTurn: true } };
  },

  purgeCorrupted: (state, { playerId, cardUid }, deps) => {
    assertCanAct(state, playerId);
    const draft = startDraft(state, deps.random);
    purgeCorrupted(draft, playerId, cardUid);
    return settle(draft, playerId, KEEPS_TURN);
  },

  fuseCards: (state, { playerId, cardId }, deps) => {
    assertCanAct(state, playerId);
    const draft = startDraft(state, deps.random);
    fuseCards(draft, playerId, cardId);
    return settle(draft, playerId, KEEPS_TURN);
  },
};
