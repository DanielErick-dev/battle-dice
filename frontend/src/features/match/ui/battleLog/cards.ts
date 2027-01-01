import { cardName, cardText } from "../cards/cardText";
import { AIM_WARDS } from "./abilities";
import { plural, type LogLines } from "./lines";

/** Cards played, turned away or changed. */
export const cardsLines: LogLines<
  | "cardPlayed"
  | "cardBlocked"
  | "cardDiscarded"
  | "cardTeleported"
  | "cardsFused"
  | "cardsResurrected"
  | "energySacrificed"
  | "cardGiven"
> = {
  cardPlayed: (event, { who, line }) =>
    line(
      event.playerId,
      `${who(event.playerId)} jogou ${cardText(event.card.cardId, event.card.fused).name}${event.targetId ? ` em ${who(event.targetId)}` : ""}`,
    ),
  cardBlocked: (event, { who, line }) =>
    line(
      event.playerId,
      `${who(event.playerId)} jogou ${cardName(event.cardId)} em ${who(event.targetId)}, mas não funcionou: ${AIM_WARDS[event.ward]}`,
    ),
  cardDiscarded: (event, { who, line }) =>
    line(event.playerId, `${who(event.playerId)} descartou ${cardText(event.card.cardId, event.card.fused).name}`),
  cardTeleported: (event, { who, line, tile }) =>
    line(
      event.playerId,
      event.path
        ? `${who(event.playerId)} caminhou hipnotizado até a ${tile(event.to)}`
        : `${who(event.playerId)} se teletransportou para a ${tile(event.to)}`,
    ),
  cardsFused: (event, { who, line }) =>
    line(event.playerId, `${who(event.playerId)} fundiu cartas em ${cardText(event.card.cardId, true).name}`),
  cardsResurrected: (event, { who, line }) =>
    line(event.playerId, `${who(event.playerId)} ressuscitou ${plural(event.cards.length, "carta", "cartas")}`),
  cardGiven: (event, { who, line }) =>
    line(event.playerId, `${who(event.playerId)} passou uma carta para ${who(event.targetId)}`),
  energySacrificed: (event, { who, line }) =>
    line(event.playerId, `${who(event.playerId)} sacrificou ${event.energy} de energia por uma carta`),
};
