import { isRival } from "../core/teams";
import { CARD_CATALOG, instanceCost, type CardId } from "./catalog";
import { cardsPerTurn } from "../abilities/basic";
import { GameRuleError } from "../core/errors";
import { alchemyAimBlocker } from "../characters/alchemist/cards";
import { aimWard } from "../core/playerStatus";
import { judgeAim } from "../characters/themis/verdict";
import { answerLove } from "../characters/enchantress/charm";
import { playerIn, updatePlayer, type Draft } from "../core/draft";
import { throwOnPile } from "./decks";
import { feedCondenser } from "../characters/alchemist/condenser";
import type { DiceRoller } from "../core/dice";
import { cardBlocker, nextPortalAhead } from "./blocker";
import { validSacrifices, validColour, validTarget, validValue, type CardChoice } from "./choice";
import { applyCardEffect, type CardEffectContext } from "./effects";
import { aimedAtClone } from "../characters/warden/shadow";
import { inkFromCard, tallyCard, validClauses } from "../characters/scribe/prophecy";
import { springBluff } from "../characters/jester/cards";
import { poisonBacklash } from "../characters/scribe/contract";
import type { CardInstance, PlayerId } from "../core/state";

/** Turned back by Themis's Silent Verdict, these do nothing to whoever aimed them. */
const VERDICT_UNDOES: readonly CardId[] = [
  "fateSwap",
  "riftCall",
  "forcedTailwind",
  "scarletMirage",
  "slipperyTrack",
  "enchantedKiss",
  "plagueBreath",
];

/** Movement cards resolve the tile they end on, like a roll would. */
export function playCard(
  draft: Draft,
  playerId: PlayerId,
  cardUid: string,
  choice: CardChoice,
  rollDie: DiceRoller,
): void {
  const { cardsPlayedThisTurn, abilityInUse } = draft.state;
  const player = playerIn(draft, playerId);
  const card = player.hand.find((candidate) => candidate.uid === cardUid);
  if (!card) throw new GameRuleError("UNKNOWN_CARD");
  const spent = cardsPlayedThisTurn >= cardsPerTurn(abilityInUse);
  if (spent && !CARD_CATALOG[card.cardId].free) throw new GameRuleError("CARD_ALREADY_PLAYED");
  const blocker = cardBlocker(draft.state, player, card.cardId, card.surcharge);
  if (blocker) throw new GameRuleError(blocker);

  const definition = CARD_CATALOG[card.cardId];
  const aims = definition.targetsOpponent || definition.targetsAlly;
  const targetId = aims ? validTarget(draft, playerId, card.cardId, choice.targetId) : null;
  // Judged on the target picked, before it's paid for: whatever turns it aside later only makes it fizzle.
  const misaimed = targetId !== null && alchemyAimBlocker(draft.state, player, playerIn(draft, targetId), card.cardId);
  if (misaimed) throw new GameRuleError(misaimed);
  const value = definition.needsValue ? validValue(choice.value) : null;
  const colour = definition.picksColour ? validColour(choice.colour) : null;
  const portal = card.cardId === "mysticGate" ? nextPortalAhead(draft.state, player.position, player.realmEntry) : null;
  const sacrificed = validSacrifices(player.hand, card, choice.sacrificeUids);
  const clauses = definition.clauses ? validClauses(choice.clauses, definition.clauses) : undefined;
  const used = new Set([cardUid, ...sacrificed.map((burnt) => burnt.uid)]);

  updatePlayer(draft, playerId, (current) => ({
    energy: current.energy - instanceCost(card),
    hand: current.hand.filter((candidate) => !used.has(candidate.uid)),
    discard: throwOnPile(current.discard, [card, ...sacrificed]),
    graveyard: [...current.graveyard, card.uid],
  }));
  draft.events.push({ type: "cardPlayed", playerId, card, targetId, value });
  feedCondenser(draft, 1 + sacrificed.length);
  inkFromCard(draft, playerId);
  tallyCard(draft, playerId);
  for (const burnt of sacrificed) {
    draft.events.push({ type: "cardDiscarded", playerId, card: burnt, hand: playerIn(draft, playerId).hand });
  }
  deliverCard(draft, playerId, card, {
    targetId,
    value,
    portal,
    rollDie,
    element: choice.element ?? null,
    clauses,
    blessings: choice.blessings,
    dance: choice.dance,
    colour,
    beastId: choice.beastId,
    beastTarget: choice.targetId,
    form: choice.form,
  });
}

/** A paid card going off past a decoy, its poison, Themis and wards; Cursed Hand Spasm shares it. */
export function deliverCard(draft: Draft, playerId: PlayerId, card: CardInstance, context: CardEffectContext): void {
  const { targetId, value, portal, rollDie } = context;
  const definition = CARD_CATALOG[card.cardId];
  if (card.bluffedBy !== undefined && isRival(draft.players, playerId, card.bluffedBy)) {
    springBluff(draft, playerId, card, card.bluffedBy);
    return;
  }
  // At a Warden's decoy, the card is spent on the decoy.
  if (!definition.targetsAlly && aimedAtClone(draft, playerId, targetId)) return;
  // A poisoned card turns on whoever plays it: aimed ones are aimed at them.
  if (card.poisoned) {
    if (poisonBacklash(draft, playerId, card) === "self")
      applyCardEffect(draft, playerId, card, { targetId: playerId, value, portal, rollDie });
    return;
  }
  const aimed = targetId === null || definition.spares || definition.targetsAlly ? null : playerIn(draft, targetId);
  // A marked attacker's next attack goes before Themis instead, and comes back on them twice as hard.
  const judgeId = aimed && judgeAim(draft, playerId, aimed.id, { cardId: card.cardId });
  if (judgeId) {
    // A swap has no side to turn, and Zarek's rifts never harm him: those are only undone.
    if (!VERDICT_UNDOES.includes(card.cardId))
      applyCardEffect(draft, judgeId, card, { targetId: playerId, value, portal, rollDie, doubled: true });
    return;
  }
  // Aimed at the Enchantress: lost if the attacker is charmed, or turned by her Love Shield.
  const struck = aimed ? answerLove(draft, playerId, aimed.id, { cardId: card.cardId }) : null;
  if (aimed && struck === null) return;
  const target = struck === null || struck === aimed?.id ? aimed : playerIn(draft, struck);
  // Thrown at a protected opponent, the card is spent for nothing.
  const ward = target && aimWard(target);
  if (target && ward) {
    draft.events.push({ type: "cardBlocked", playerId, targetId: target.id, cardId: card.cardId, ward });
    return;
  }
  applyCardEffect(draft, playerId, card, target && target !== aimed ? { ...context, targetId: target.id } : context);
}
