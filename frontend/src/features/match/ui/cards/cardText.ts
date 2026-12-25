import {
  FUSED_AEGIS_TURNS,
  FUSED_BLAST_PUSH,
  FUSED_HERB_CHARGE,
  FUSED_LUCKY_BONUS,
  FUSED_SCROLL_DRAWS,
  FUSED_SHIELD_ARMOUR,
  FUSED_WIND_STEP_TILES,
} from "@/game/domain/cards/fusion";
import type { CardId, Rarity } from "@/game/domain/cards/catalog";
import { BASIC_CARD_TEXT } from "./cardTextBasic";
import { EXCLUSIVE_CARD_TEXT_A } from "./cardTextExclusiveA";
import { EXCLUSIVE_CARD_TEXT_B } from "./cardTextExclusiveB";

/** Player-facing card copy (pt-BR). Rules live in the domain; this is only what the card says. */
export const CARD_TEXT: Readonly<Record<CardId, { name: string; description: string }>> = {
  ...BASIC_CARD_TEXT,
  ...EXCLUSIVE_CARD_TEXT_A,
  ...EXCLUSIVE_CARD_TEXT_B,
};

export const RARITY_LABEL: Readonly<Record<Rarity, string>> = {
  common: "Comum",
  uncommon: "Incomum",
  rare: "Rara",
  epic: "Épica",
  legendary: "Lendária",
};

/** What a relic's footer says in place of its rarity; one found in hell has its own. */
export const RELIC_LABEL = "Divina · Caminho Celestial";
export const HOPE_LABEL = "Esperança · Inferno";
export const FUSED_LABEL = "Fundida · 3 em 1";
/** Added to a character's own card's rarity. */
export const EXCLUSIVE_LABEL = "Exclusiva";

/** What a fused card is called and says instead (see fusion.ts); only the cards that fuse. */
const FUSED_TEXT: Readonly<Partial<Record<CardId, { name: string; description: string }>>> = {
  windStep: {
    name: "Vendaval",
    description: `Avance ${FUSED_WIND_STEP_TILES} casas. A casa onde parar tem efeito.`,
  },
  healingHerb: {
    name: "Elixir da Vida",
    description: `Sua energia enche até o máximo, a habilidade carrega +${FUSED_HERB_CHARGE} e cancela o “perde a vez”.`,
  },
  luckyCharm: {
    name: "Trevo Dourado",
    description: `Some +${FUSED_LUCKY_BONUS} à sua próxima rolagem.`,
  },
  arcaneShield: {
    name: "Égide Arcana",
    description: `Escudo Arcano e, por ${FUSED_SHIELD_ARMOUR} rodadas, nada que os oponentes lancem em você funciona.`,
  },
  ancientScroll: {
    name: "Grimório Proibido",
    description: `Compre ${FUSED_SCROLL_DRAWS} cartas do seu baralho.`,
  },
  arcaneBlast: {
    name: "Tempestade Arcana",
    description: `Empurre um oponente ${FUSED_BLAST_PUSH} casas para trás.`,
  },
  celestialLight: {
    name: "Aurora Divina",
    description: "Energia cheia, habilidade pronta, e você se livra do “perde a vez” e da neve.",
  },
  heavenlyAegis: {
    name: "Santuário Celestial",
    description: `Escudo Arcano e, por ${FUSED_AEGIS_TURNS} rodadas, nada que os oponentes lancem funciona, nem o tempo.`,
  },
  ascension: {
    name: "Apoteose",
    description: "Sua habilidade fica pronta na hora, e você joga de novo depois deste turno.",
  },
};

/** The words on a card: its fused form's when it's fused. */
/** A card named by an event, which may keep it secret (see projection.ts). */
export function cardName(cardId: CardId): string {
  return cardId in CARD_TEXT ? CARD_TEXT[cardId].name : "uma carta secreta";
}

export function cardText(cardId: CardId, fused = false): { name: string; description: string } {
  return (fused && FUSED_TEXT[cardId]) || CARD_TEXT[cardId];
}
