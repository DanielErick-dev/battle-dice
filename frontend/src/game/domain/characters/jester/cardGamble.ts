import { rivalsOf } from "../../core/teams";
import { feedCondenser } from "../alchemist/condenser";
import { randomId, randomItem } from "../../core/random";
import type { AbilityPower } from "../../abilities/ability";
import { CARD_CATALOG, RARITY_LEVEL, cardsOfLevel, rarityLevel } from "../../cards/catalog";
import { throwOnPile } from "../../cards/decks";
import type { AbilityId } from "../../abilities/ability";
import { opponentsInReach, opponentsInSpace, sameSpace } from "../../board/reach";
import type { DiceRoller } from "../../core/dice";
import { conjureCard, discardRandom, drawCard, giveCard, handOverCards, looseCards } from "../../cards/hand";
import { playerIn, updatePlayer, type Draft } from "../../core/draft";
import { gainEnergy, loseEnergy } from "../../core/energy";
import { GameRuleError } from "../../core/errors";
import { aimWard } from "../../core/playerStatus";
import { answerLove } from "../enchantress/charm";
import { VERDICT_MULTIPLIER, judgeAim } from "../themis/verdict";
import type { Board } from "../../board/types";
import type { CardInstance, Player, PlayerId } from "../../core/state";

/** Card Gamble's die: this value or lower goes wrong. */
export const CARD_GAMBLE_LOSES_UP_TO = 2;
export const CARD_GAMBLE_STOLEN = 2;
export const CARD_GAMBLE_LOST = 1;
/** What a bet puts at stake: the Jester must hold it to play, and loses it on a bad roll. */
export const CARD_GAMBLE_ENERGY = 2;
export const CARD_GAMBLE_JACKPOT_ENERGY = 3;
/** Alone on the board, a won Card Gamble draws instead. */
export const CARD_GAMBLE_DRAWS = 2;
/** This roll steals epics first; alone, it conjures CARD_GAMBLE_EPICS epics instead of drawing. */
export const CARD_GAMBLE_JACKPOT = 6;
export const CARD_GAMBLE_EPICS = 2;

/** The buy-in: a card and the energy a bad roll costs. */
export function hasStake(player: Player): boolean {
  return looseCards(player.hand).length > 0 && player.energy >= CARD_GAMBLE_ENERGY;
}

/**
 * Cards always move at random; a win against someone out of reach is blocked, but a loss still costs a card. Bet
 * against, the Enchantress answers before the die: refused, only the charge is spent.
 */
export function playCardGamble(
  draft: Draft,
  playerId: PlayerId,
  rollDie: DiceRoller,
  targetId?: PlayerId,
  power?: AbilityPower,
): void {
  const { board } = draft.state;
  const reachable = opponentsInReach(board, draft.players, playerId);
  const targets = gambleTargets(board, draft.players, playerId);
  if (power === "fortune" && reachable.length > 0) throw new GameRuleError("INVALID_TARGET");
  if (targetId !== undefined && !targets.some((opponent) => opponent.id === targetId)) {
    throw new GameRuleError("INVALID_TARGET");
  }

  // With one opponent there's nobody else the bet could be against, picked or not.
  const aimedId = targetId ?? (power !== "fortune" && reachable.length === 1 ? reachable[0]?.id : undefined);
  const inSight = opponentsInSpace(board, draft.players, playerId).some((opponent) => opponent.id === aimedId);
  const betOn =
    aimedId !== undefined && inSight ? answerLove(draft, playerId, aimedId, { ability: "cardGamble" }) : aimedId;
  if (betOn === null) return;

  const { value, rigged } = throwLuckyDie(draft, playerId, rollDie);
  const flipped = rigged === undefined ? {} : { rigged };
  if (power === "fortune") {
    draft.events.push({ type: "gambleRolled", playerId, value, won: true, fortune: true, ...flipped });
    for (let draw = 0; draw < value; draw++) drawCard(draft, playerId);
    return;
  }
  const won = value > CARD_GAMBLE_LOSES_UP_TO;
  const jackpot = value >= CARD_GAMBLE_JACKPOT;
  const prize = jackpot ? CARD_GAMBLE_JACKPOT_ENERGY : CARD_GAMBLE_ENERGY;
  draft.events.push({ type: "gambleRolled", playerId, value, won, ...flipped });

  if (draft.players.length === 1) {
    if (won) moveEnergy(draft, playerId, null, playerId, prize);
    else moveEnergy(draft, playerId, playerId, null);
    if (jackpot) conjureEpics(draft, playerId);
    else if (won) for (let draw = 0; draw < CARD_GAMBLE_DRAWS; draw++) drawCard(draft, playerId);
    else discardRandom(draft, playerId);
    return;
  }

  // Bet against someone out of reach: nobody on the other side to win from, and a loss still costs a card.
  // Turned by a Love Shield, the bet is against whoever it struck, the Jester's own partner included.
  const turned = betOn !== undefined && betOn !== aimedId;
  const chosen = turned ? playerIn(draft, betOn) : targets.find((opponent) => opponent.id === betOn);
  const open = (player: Player) =>
    turned ? aimWard(player) === null : reachable.some((opponent) => opponent.id === player.id);
  const shielded = chosen && !open(chosen) ? chosen : undefined;
  if (shielded || reachable.length === 0) {
    if (!won) {
      moveEnergy(draft, playerId, playerId, null);
      discardRandom(draft, playerId);
    } else if (shielded) {
      const ward = sameSpace(board, shielded.position, playerIn(draft, playerId).position)
        ? (aimWard(shielded) ?? "away")
        : "away";
      draft.events.push({ type: "abilityBlocked", playerId, targetId: shielded.id, ability: "cardGamble", ward });
    }
    return;
  }

  if (won) {
    const holding = reachable.filter((opponent) => opponent.hand.length > 0);
    const withEpics = holding.filter((opponent) => opponent.hand.some(isEpic));
    const drawn =
      chosen ?? pick(draft, jackpot && withEpics.length > 0 ? withEpics : holding) ?? pick(draft, reachable);
    const answered = chosen || !drawn ? drawn?.id : answerLove(draft, playerId, drawn.id, { ability: "cardGamble" });
    const victim = answered ? playerIn(draft, answered) : undefined;
    const ward = victim && aimWard(victim);
    if (victim && ward) {
      draft.events.push({ type: "abilityBlocked", playerId, targetId: victim.id, ability: "cardGamble", ward });
      return;
    }
    const judgeId = victim && judgeAim(draft, playerId, victim.id, { ability: "cardGamble" });
    if (judgeId) {
      moveEnergy(draft, playerId, playerId, judgeId);
      moveCards(draft, playerId, judgeId, CARD_GAMBLE_STOLEN * VERDICT_MULTIPLIER, jackpot);
    } else if (victim) {
      moveEnergy(draft, playerId, victim.id, playerId, prize);
      stealCards(draft, victim.id, playerId, CARD_GAMBLE_STOLEN, jackpot);
    }
    return;
  }
  const taker = chosen ?? pick(draft, reachable);
  if (taker) {
    moveEnergy(draft, playerId, playerId, taker.id);
    moveCards(draft, playerId, taker.id, CARD_GAMBLE_LOST);
  }
}

/** The die of fortune; under a Marked Card a losing roll comes up a jackpot (`rigged` is what it had shown). */
export function throwLuckyDie(
  draft: Draft,
  playerId: PlayerId,
  rollDie: DiceRoller,
): { value: number; rigged?: number } {
  const rolled = rollDie();
  if (!playerIn(draft, playerId).luckRigged) return { value: rolled };
  updatePlayer(draft, playerId, () => ({ luckRigged: false }));
  return rolled > CARD_GAMBLE_LOSES_UP_TO ? { value: rolled } : { value: CARD_GAMBLE_JACKPOT, rigged: rolled };
}

/** From nobody (won alone) or to nobody (a loss with no one to collect it); a loser hands over what they have. */
export function moveEnergy(
  draft: Draft,
  playerId: PlayerId,
  from: PlayerId | null,
  to: PlayerId | null,
  amount: number = CARD_GAMBLE_ENERGY,
): void {
  const lost = from === null ? 0 : loseEnergy(draft, from, amount);
  const gained = to === null ? 0 : gainEnergy(draft, to, from === null ? amount : lost);
  if (lost > 0 || gained > 0) draft.events.push({ type: "gambleEnergy", playerId, from, to, lost, gained });
}

/** Opponents in the same place, armoured or not; with none to win from, every opponent. */
export function gambleTargets(board: Board, players: readonly Player[], playerId: PlayerId): Player[] {
  if (opponentsInReach(board, players, playerId).length > 0) return opponentsInSpace(board, players, playerId);
  return rivalsOf(players, playerId);
}

function moveCards(draft: Draft, from: PlayerId, to: PlayerId, count: number, epicsFirst = false): void {
  handOverCards(draft, from, to, pickCards(draft, from, count, epicsFirst));
}

function stealCards(draft: Draft, from: PlayerId, to: PlayerId, count: number, epicsFirst: boolean): void {
  seizeCards(draft, to, [{ from, cards: pickCards(draft, from, count, epicsFirst) }]);
}

/** The gambler's own win: another character's card would be dead in their hand, so it's forged instead. */
export function seizeCards(
  draft: Draft,
  to: PlayerId,
  takes: readonly { from: PlayerId; cards: readonly CardInstance[] }[],
): void {
  const { ability } = playerIn(draft, to);
  // Every discard before any card arrives: the screen drops an open discard prompt when a card is thrown away.
  const forgeries = takes.flatMap(({ from, cards }) =>
    cards.filter((card) => isForeign(card, ability)).map((card) => forgeCard(draft, from, to, card)),
  );
  for (const { from, cards } of takes) {
    handOverCards(
      draft,
      from,
      to,
      cards.filter((card) => !isForeign(card, ability)),
    );
  }
  for (const forgery of forgeries) giveCard(draft, to, forgery);
}

function isForeign(card: CardInstance, ability: AbilityId | null): boolean {
  const { exclusive } = CARD_CATALOG[card.cardId];
  return Boolean(exclusive) && exclusive !== ability;
}

/** The original goes onto its owner's discard pile; the copy is a shared-deck card of the same rarity. */
function forgeCard(draft: Draft, from: PlayerId, to: PlayerId, original: CardInstance): CardInstance {
  updatePlayer(draft, from, (player) => ({
    hand: player.hand.filter((held) => held.uid !== original.uid),
    discard: throwOnPile(player.discard, [original]),
  }));
  feedCondenser(draft, 1);
  draft.events.push({ type: "cardDiscarded", playerId: from, card: original, hand: playerIn(draft, from).hand });
  draft.events.push({ type: "cardForged", playerId: to, from, original: original.cardId });
  const pool = cardsOfLevel(rarityLevel(original.cardId), { withOpponents: true }).filter(
    (cardId) => !CARD_CATALOG[cardId].relic,
  );
  return { uid: randomId(draft.random), cardId: randomItem(pool, draft.random) };
}

/** Fewer if the hand is smaller; `epicsFirst` takes epics while there are any. */
export function pickCards(draft: Draft, from: PlayerId, count: number, epicsFirst: boolean): CardInstance[] {
  const hand = looseCards(playerIn(draft, from).hand);
  const piles = epicsFirst ? [hand.filter(isEpic), hand.filter((card) => !isEpic(card))] : [[...hand]];
  const cards: CardInstance[] = [];
  for (const pile of piles) {
    while (cards.length < count && pile.length > 0) {
      cards.push(...pile.splice(Math.floor(draft.random() * pile.length), 1));
    }
  }
  return cards;
}

/** Epic or better: what the jackpot goes after. */
function isEpic(card: CardInstance): boolean {
  return rarityLevel(card.cardId) >= RARITY_LEVEL.epic;
}

/** Alone on the board, so none that needs an opponent or a teammate, nor one behind a level; they join the deck for good. */
function conjureEpics(draft: Draft, playerId: PlayerId): void {
  const pool = Object.values(CARD_CATALOG).filter(
    (definition) =>
      definition.rarity === "epic" &&
      !definition.relic &&
      !definition.exclusive &&
      !definition.targetsOpponent &&
      !definition.needsOpponent &&
      !definition.needsAlly &&
      definition.unlockLevel === undefined,
  );
  for (let index = 0; index < CARD_GAMBLE_EPICS && pool.length > 0; index++) {
    const card: CardInstance = {
      uid: randomId(draft.random),
      cardId: randomItem(pool, draft.random).id,
    };
    conjureCard(draft, playerId, card);
  }
}

function pick<T>(draft: Draft, options: readonly T[]): T | undefined {
  return options[Math.floor(draft.random() * options.length)];
}
