import { DEBT_PUSH } from "@/game/domain/cards/hellDebt";
import { STAR_REACH } from "@/game/domain/cards/rewards";
import { LUCKY_CHARM_BONUS } from "@/game/domain/cards/effects";
import { AEGIS_TURNS, ARCANE_BLAST_PUSH, HEALING_HERB_ENERGY } from "@/game/domain/cards/effects";
import { BREATH_ENERGY, CRY_BONUS, SHOVE_TILES } from "@/game/domain/cards/allies";
import type { CardId } from "@/game/domain/cards/catalog";

/** The copy of the cards anyone can draw, relics included (see cardText.ts). */
export const BASIC_CARD_TEXT = {
  windStep: { name: "Passo do Vento", description: "Avance 3 casas. A casa onde parar tem efeito." },
  healingHerb: {
    name: "Erva Curativa",
    description: `Recupere ${HEALING_HERB_ENERGY} de energia e cancele o “perde a vez”.`,
  },
  arcaneShield: {
    name: "Escudo Arcano",
    description: "A próxima armadilha não tem efeito sobre você.",
  },
  ancientScroll: {
    name: "Pergaminho Antigo",
    description: "Compre 2 cartas do seu baralho.",
  },
  friendlyShove: {
    name: "Empurrão Amigo",
    description: `Um aliado avança ${SHOVE_TILES} casas. A casa onde ele parar tem efeito.`,
  },
  sharedBreath: {
    name: "Fôlego Compartilhado",
    description: `Um aliado ganha ${BREATH_ENERGY} de energia e recupera uma vez perdida.`,
  },
  battleCry: {
    name: "Grito de Guerra",
    description: `Você e todo o seu time somam +${CRY_BONUS} na próxima rolagem.`,
  },
  luckyCharm: {
    name: "Amuleto da Sorte",
    description: `Some +${LUCKY_CHARM_BONUS} à sua próxima rolagem.`,
  },
  berserkFury: {
    name: "Fúria Selvagem",
    description: "Na próxima rolagem, role 2 dados e some os dois.",
  },
  oracleEye: {
    name: "Olho do Oráculo",
    description: "Na próxima rolagem, role 2 dados e fique com o maior.",
  },
  arcaneBlast: {
    name: "Rajada Arcana",
    description: `Empurre um oponente ${ARCANE_BLAST_PUSH} casas para trás.`,
  },
  blindingFlash: {
    name: "Clarão Ofuscante",
    description: "Um oponente perde a próxima vez.",
  },
  mysticGate: {
    name: "Portal Místico",
    description: "Vá direto ao próximo portal e atravesse-o.",
  },
  fateRune: {
    name: "Runa do Destino",
    description: "Escolha o valor da sua próxima rolagem.",
  },
  ancestralAwakening: {
    name: "Despertar Ancestral",
    description: "Some +3 às suas próximas 2 rolagens.",
  },
  fateSwap: {
    name: "Troca de Destinos",
    description: "Troque de lugar com um oponente.",
  },
  abyssCall: {
    name: "Chamado do Abismo",
    description: "Arraste um oponente para o inferno: ele percorre todo o inferno e volta onde estava.",
  },
  celestialLight: {
    name: "Luz Celestial",
    description: "Sua energia enche até o máximo.",
  },
  heavenlyAegis: {
    name: "Égide Celestial",
    description: `Nada que os oponentes lancem em você funciona por ${AEGIS_TURNS} rodadas, nem o tempo do Cronos.`,
  },
  ascension: { name: "Ascensão", description: "Sua habilidade fica pronta na hora." },
  hellDebt: {
    name: "Dívida do Inferno",
    description: `Fora do Inferno: marque a alma de um oponente. A cada turno ele paga um dos castigos que você sofreu lá; sem ter o que pagar, recua ${DEBT_PUSH} casas.`,
  },
  shootingStar: {
    name: "Estrela Cadente",
    description: `Caia na casa do oponente logo à sua frente, a até ${STAR_REACH} casas. A casa tem efeito.`,
  },
  answeredPrayer: { name: "Prece Atendida", description: "Receba na hora uma relíquia do Céu, sorteada." },
  goldenHourglass: { name: "Ampulheta Dourada", description: "Jogue de novo ao fim deste turno." },
} satisfies Partial<Record<CardId, { name: string; description: string }>>;
