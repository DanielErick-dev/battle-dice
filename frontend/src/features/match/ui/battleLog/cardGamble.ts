import { BLUFF_BACK, COIN_BACK } from "@/game/domain/characters/jester/cards";
import { cardName, cardText } from "../cards/cardText";
import { plural, type LogLines } from "./lines";

/** The Jester. */
export const cardGambleLines: LogLines<
  | "gambleRolled"
  | "luckRigged"
  | "bluffPlanted"
  | "bluffCalled"
  | "rouletteSpun"
  | "coinTossed"
  | "gambleEnergy"
  | "cardsStolen"
  | "cardForged"
> = {
  gambleRolled: (event, { who, line }) =>
    line(
      event.playerId,
      `${who(event.playerId)} apostou ${event.allIn ? "tudo contra a mesa" : event.fortune ? "na sorte" : "contra um oponente"}, tirou ${event.value} e ${event.won ? "ganhou" : "perdeu"}`,
    ),
  luckRigged: ({ playerId }, { who, line }) =>
    line(playerId, `${who(playerId)} marcou o próximo dado da sorte: ele não perde`),
  // Told to nobody: the bluff only comes out when the card is played.
  bluffPlanted: () => null,
  bluffCalled: ({ playerId, by, cardId, penalty, lost }, { who, line }) => {
    const price =
      penalty === "card"
        ? "deve uma carta"
        : penalty === "energy"
          ? `perde ${lost} de energia`
          : `recua ${BLUFF_BACK} casas`;
    return line(playerId, `${cardName(cardId)} de ${who(playerId)} era um blefe de ${who(by)}: ${price}`);
  },
  rouletteSpun: ({ playerId, colour, won }, { who, line }) =>
    line(
      playerId,
      `${who(playerId)} apostou no ${colour === "red" ? "vermelho (casas pares)" : "preto (casas ímpares)"} e ${won ? "acertou" : "errou"}`,
    ),
  coinTossed: ({ playerId, heads, gained }, { who, line }) =>
    line(
      playerId,
      heads
        ? `${who(playerId)} tirou cara: +${gained} de energia e pode jogar outra carta`
        : `${who(playerId)} tirou coroa e recua ${COIN_BACK} casas`,
    ),
  gambleEnergy: ({ playerId, from, to, lost, gained }, { who, line }) => {
    if (from && to) return line(to, `${who(to)} levou ${lost} de energia de ${who(from)} na aposta`);
    return line(
      playerId,
      from
        ? `${who(playerId)} perdeu ${lost} de energia na aposta`
        : `${who(playerId)} ganhou ${gained} de energia na aposta`,
    );
  },
  cardForged: (event, { who, line }) =>
    line(
      event.playerId,
      `${who(event.playerId)} falsificou ${cardText(event.original).name}, de ${who(event.from)}: ganhou outra carta da mesma raridade`,
    ),
  cardsStolen: (event, { who, line }) =>
    line(
      event.playerId,
      event.cards.length > 0
        ? `${who(event.playerId)} roubou ${plural(event.cards.length, "carta", "cartas")} de ${who(event.from)}`
        : `${who(event.playerId)} tentou roubar ${who(event.from)}, mas a mão estava vazia`,
    ),
};
