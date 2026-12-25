import { cardText } from "../cards/cardText";
import { plural, type LogLines } from "./lines";

/** The Jester. */
export const cardGambleLines: LogLines<"gambleRolled" | "gambleEnergy" | "cardsStolen" | "cardForged"> = {
  gambleRolled: (event, { who, line }) =>
    line(
      event.playerId,
      `${who(event.playerId)} apostou ${event.fortune ? "na sorte" : "contra um oponente"}, tirou ${event.value} e ${event.won ? "ganhou" : "perdeu"}`,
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
