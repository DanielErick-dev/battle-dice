import { CARD_CATALOG, RARITY_LEVEL, type CardDefinition, type CardId, type Rarity } from "@/game/domain/cards/catalog";
import { FUSIBLE_CARDS } from "@/game/domain/cards/fusion";
import { CHARACTER_IDS, CHARACTERS, type CharacterDefinition } from "@/features/characters";
import { cardText } from "@/features/match/ui/cards/cardText";

export interface CardGroup {
  id: string;
  title: string;
  color: string;
  cards: readonly CardDefinition[];
}

const byRarity = (a: CardDefinition, b: CardDefinition) => RARITY_LEVEL[a.rarity] - RARITY_LEVEL[b.rarity];

/** Every card there is: the shared deck, the cards opened by level, the realms' relics, then each character's own (a fallen form's apart). */
export function cardGroups(): CardGroup[] {
  const all = Object.values(CARD_CATALOG).filter((card) => !card.token);
  const shared = all.filter((card) => !card.exclusive);
  const own = CHARACTER_IDS.flatMap((id) => {
    const { name, color, ability, fallenAbility }: CharacterDefinition = CHARACTERS[id];
    return [
      { id: id as string, title: name, color, ability },
      ...(fallenAbility
        ? [{ id: `${id}-fallen`, title: `${name} · Caído`, color: "#b91c1c", ability: fallenAbility }]
        : []),
    ].map(({ ability: owner, ...group }) => ({ ...group, cards: all.filter((card) => card.exclusive === owner) }));
  });
  return [
    {
      id: "shared",
      title: "Baralho comum",
      color: "#f59e0b",
      cards: shared.filter((card) => !card.relic && !card.unlockLevel),
    },
    { id: "levels", title: "Cartas de nível", color: "#fbbf24", cards: shared.filter((card) => card.unlockLevel) },
    {
      id: "relics",
      title: "Relíquias do Céu",
      color: "#fde68a",
      cards: shared.filter((card) => card.relic && !card.infernal),
    },
    { id: "hope", title: "Esperança do Inferno", color: "#fb923c", cards: shared.filter((card) => card.infernal) },
    ...own,
  ]
    .filter((group) => group.cards.length > 0)
    .map((group) => ({ ...group, cards: [...group.cards].sort(byRarity) }));
}

export interface CardFilter {
  search: string;
  rarity: Rarity | null;
  /** A group's id, or null for all of them. */
  group: string | null;
}

const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

/** The decks whose owner has a word starting with what was typed, in the page's order; all of them for nothing typed. */
export function decksNamed(groups: readonly CardGroup[], typed: string): CardGroup[] {
  const wanted = plain(typed.trim());
  return groups.filter(({ title }) => plain(` ${title}`).includes(` ${wanted}`));
}

/** The groups with only the cards that match; the ones left empty are gone. */
export function filterGroups(groups: readonly CardGroup[], { search, rarity, group }: CardFilter): CardGroup[] {
  const wanted = plain(search.trim());
  return groups
    .filter(({ id }) => group === null || id === group)
    .map((shown) => ({
      ...shown,
      cards: shown.cards.filter((card) => {
        const { name, description } = cardText(card.id);
        return (
          (rarity === null || card.rarity === rarity) && plain(`${name} ${description} ${shown.title}`).includes(wanted)
        );
      }),
    }))
    .filter(({ cards }) => cards.length > 0);
}

/** Whether three copies fuse into one (see fusion.ts). */
export function fuses(cardId: CardId): boolean {
  return FUSIBLE_CARDS.includes(cardId);
}
