import { BLESSING_TEXT } from "../blessingText";
import { plural, type LogLines } from "./lines";

/** Seraphiel's Celestial Echo and both decks' cards. */
export const seraphCardsLines: LogLines<
  | "echoReady"
  | "echoed"
  | "pillarRaised"
  | "judgmentBlessed"
  | "heavenDesecrated"
  | "ashAura"
  | "apocalypseFallen"
  | "hellGateOpened"
> = {
  echoReady: (event, { who, line }) => line(event.playerId, `O Eco Celestial de ${who(event.playerId)} despertou`),
  echoed: (event, { who, line }) =>
    line(
      event.playerId,
      event.blessing
        ? `${who(event.playerId)} duplicou ${BLESSING_TEXT[event.blessing].name} com o Eco Celestial`
        : `${who(event.playerId)} duplicou uma carta do Céu com o Eco Celestial`,
    ),
  pillarRaised: (event, { who, line }) => line(event.playerId, `${who(event.playerId)} ergueu o Pilar de Luz Sagrada`),
  judgmentBlessed: (event, { who, line }) =>
    line(
      event.playerId,
      `${who(event.playerId)} recebeu ${event.blessings.map((blessing) => BLESSING_TEXT[blessing].name).join(" e ")} em dobro`,
    ),
  heavenDesecrated: (event, { who, line }) =>
    line(
      event.playerId,
      `${who(event.playerId)} queimou ${plural(event.count, "carta", "cartas")} do Céu de ${who(event.targetId)}`,
    ),
  ashAura: (event, { who, line }) =>
    line(
      event.playerId,
      `A Aura de Cinzas de ${who(event.playerId)} atingiu ${plural(event.victims.length, "rival", "rivais")}`,
    ),
  apocalypseFallen: (event, { who, line }) =>
    line(event.playerId, `${who(event.playerId)} jogou ${plural(event.victims.length, "rival", "rivais")} no Inferno`),
  hellGateOpened: (event, { who, line, tile }) =>
    line(event.playerId, `${who(event.playerId)} abriu um portal para o Inferno na ${tile(event.tile)}`),
};
