import { ERROR_MESSAGES } from "../../model/matchStore";
import { cardBlocker, type CardTable } from "@/game/domain/cards/blocker";
import { cardTargets } from "@/game/domain/cards/choice";
import { CARD_CATALOG, instanceCost } from "@/game/domain/cards/catalog";
import { alliesOf } from "@/game/domain/core/teams";
import type { CardInstance, Element, Player } from "@/game/domain/types";
import { exchangeSource } from "@/game/domain/characters/tenzai/cards";
import { ELEMENTS } from "@/game/domain/characters/tenzai/types";

/** Everything that decides whether a card in hand can be played now (see CardHand). */
export interface CardPlayContext {
  table: CardTable;
  player: Player;
  /** Everyone in the match: who a card can be aimed at comes from them. */
  players: readonly Player[];
  canPlay: boolean;
  cardsLeft: number;
}

/** The opponents a card in hand can be aimed at (see cardTargets). */
export function cardTargetsFor({ table, player, players }: CardPlayContext, card: CardInstance): Player[] {
  return cardTargets(table, players, player.id, card.cardId);
}

/** The elements Tenzai's Elemental Exchange can turn one of his creations into. */
export function exchangeElements({ table, player }: CardPlayContext): Element[] {
  return ELEMENTS.filter((element) => exchangeSource(table.elementals, player.id, element) !== null);
}

/** Why a card can't be played right now, in words; null when it can. */
export function cardBlockReason(context: CardPlayContext, card: CardInstance): string | null {
  const { table, player, canPlay, cardsLeft } = context;
  if (cardsLeft === 0 && !CARD_CATALOG[card.cardId].free) return "Você já usou as cartas deste turno";
  if (!canPlay) return "Aguarde sua vez";
  const blocker = cardBlocker(table, player, card.cardId, card.surcharge);
  switch (blocker) {
    case "SEALED_SCROLL":
      return "Pergaminho selado: não dá para jogar, só rasgar";
    case "SILENCED":
      return "Silenciado por um selo: sem cartas neste turno";
    case "NOT_ENOUGH_ENERGY":
      return `Energia insuficiente: precisa de ${instanceCost(card)}, você tem ${player.energy}`;
    case "ALREADY_SHIELDED":
      return "O Escudo Arcano já está ativo";
    case "DICE_BOOST_ACTIVE":
      return "Já há uma carta de dado esperando a próxima rolagem";
    case "NO_PORTAL_AHEAD":
      return "Não há portal à frente";
    case "ENERGY_FULL":
      return "Sua energia já está no máximo";
    case "ABILITY_ALREADY_READY":
      return "Sua habilidade já está pronta";
    case "NO_HELL":
      return "Não há inferno neste tabuleiro";
    case "NOT_YOUR_CARD":
      return "Carta de outro personagem: só o dono pode usá-la";
    case "VOID_FULL":
      return "O Vazio já está cheio";
    case "VOID_EMPTY":
      return "O Vazio está vazio";
    case "NO_HARM_AHEAD":
      return "Nenhuma armadilha à vista à frente";
    case "NO_SACRIFICE":
      return CARD_CATALOG[card.cardId].stake
        ? "Precisa de mais 2 cartas na mão: uma para queimar e uma para apostar"
        : "Precisa de outra carta na mão para queimar";
    case "NO_TARGET_AHEAD":
      return "Nenhum oponente desprotegido à sua frente";
    case "NO_SNOW_AHEAD":
      return "Nenhuma neve ou gelo seu nas próximas 10 casas";
    case "NO_SNOWBOUND":
      return "Nenhum oponente preso na neve ou no gelo";
    case "NO_BLACK_FIRE":
      return "Não há fogo negro no tabuleiro";
    case "LUCK_ALREADY_RIGGED":
      return "Você já tem uma Carta Marcada esperando o dado da sorte";
    case "NO_BEAST":
      return "Nenhuma fera sua pode agir agora";
    case "NO_WOLF":
      return "Precisa de um lobo seu no mapa";
    case "TWIN_ALREADY_OUT":
      return "O segundo lobo já está no mapa";
    case "NO_PREY":
      return "Nenhum rival no caminho para caçar";
    case "BEASTS_STAY_OUT":
      return "Só no caminho principal, fora do céu e do inferno";
    case "CAUGHT_IN_WEB":
      return "Uma fera da Morwen não deixa você entrar nesse portal";
    case "NO_ONE_HERE":
      return "Nenhum oponente no mesmo lugar que você";
    case "NO_ALLY":
      return alliesOf(table.players, player.id).length > 0
        ? "Seu aliado está fora do tabuleiro"
        : "Só em partidas de time: precisa de um aliado";
    case "STILL_IN_HELL":
      return "Só depois de sair do Inferno";
    case "NO_HELL_WOUNDS":
      return "O Inferno ainda não tirou nada de você: não há dívida para cobrar";
    case "NO_STAR_TARGET":
      return "Nenhum oponente à frente ao alcance da estrela";
    case "NO_CREATION":
      return "Precisa de uma muralha, laço ou brisa sua em jogo";
    case null:
      break;
    default:
      return ERROR_MESSAGES[blocker];
  }
  if (CARD_CATALOG[card.cardId].targetsOpponent && cardTargetsFor(context, card).length === 0) {
    if (card.cardId === "abyssCall") return "Ninguém fora do céu ou do inferno ao seu alcance";
    if (card.cardId === "bluff") return "Nenhum oponente com carta para blefar";
    if (card.cardId === "finalJudgment") return "Todos ao alcance estão na sua casa";
    if (card.cardId === "scarletMirage") return "Nenhum oponente a até 6 casas de um fogo negro seu";
    if (card.cardId === "slipperyTrack") return "Nenhum oponente a até 4 casas de uma neve ou gelo seu";
    return card.cardId === "riftCall" ? "Nenhum oponente com uma fenda sua atrás dele" : "Sem oponentes";
  }
  return null;
}
