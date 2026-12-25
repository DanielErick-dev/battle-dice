import { CARD_CATALOG, type CardDefinition, type Rarity } from "./catalog";
import { randomId, shuffle, type RandomSource } from "../core/random";
import type { AbilityId } from "../abilities/ability";
import type { CardId } from "./catalog";
import type { CardInstance } from "../core/state";

/** Copies per card in the standard deck (relics are never in it). */
const COPIES_BY_RARITY: Readonly<Record<Rarity, number>> = {
  common: 3,
  uncommon: 2,
  rare: 2,
  epic: 1,
  legendary: 1,
};

function facesOpponent(definition: CardDefinition): boolean {
  return definition.targetsOpponent || definition.needsOpponent === true;
}

/** Everyone's deck until collections exist: 20 cards solo, 26 with opponents. */
export function standardDeck({ withOpponents }: { withOpponents: boolean }): CardId[] {
  return Object.values(CARD_CATALOG)
    .filter(
      (definition) =>
        !definition.relic &&
        !definition.exclusive &&
        !definition.token &&
        (withOpponents || !facesOpponent(definition)),
    )
    .flatMap((definition) => Array<CardId>(COPIES_BY_RARITY[definition.rarity]).fill(definition.id));
}

/** A character's own cards, one copy each, shuffled into the standard deck of whoever has `ability`. */
function exclusiveCards(ability: AbilityId | null, { withOpponents }: { withOpponents: boolean }): CardId[] {
  return Object.values(CARD_CATALOG)
    .filter(
      (definition) =>
        ability !== null && definition.exclusive === ability && (withOpponents || !facesOpponent(definition)),
    )
    .map((definition) => definition.id);
}

/** The deck a player starts with when the match doesn't hand one in. */
export function characterDeck(ability: AbilityId | null, options: { withOpponents: boolean }): CardId[] {
  return [...standardDeck(options), ...exclusiveCards(ability, options)];
}

export function buildDeck(cards: readonly CardId[], random: RandomSource): CardInstance[] {
  return shuffle(
    cards.map((cardId) => ({ uid: randomId(random), cardId })),
    random,
  );
}

/** Risen cards (Resurrection) crumble instead, gone from the game, and so do Sealed Scrolls; poison and stars wash off. */
export function throwOnPile(pile: readonly CardInstance[], cards: readonly CardInstance[]): CardInstance[] {
  return [...pile, ...cards.filter((card) => !card.risen && !card.scroll).map((card) => cleanCopy(card))];
}

/** A card back on the pile loses what a hand put on it: the poison, a prophecy's stars and a bluff. */
function cleanCopy(card: CardInstance): CardInstance {
  const copy = { ...card };
  delete copy.poisoned;
  delete copy.surcharge;
  delete copy.bluffedBy;
  return copy;
}
