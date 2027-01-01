import type { NecromancerEvent } from "@/game/domain/characters/necromancer/types";
import { plural, type LogLines } from "./lines";

const rounds = (count: number) => plural(count, "rodada", "rodadas");
const skeletons = (count: number) => plural(count, "esqueleto", "esqueletos");

/** The Necromancer's souls, skeletons, plague and cards. */
export const necromancerLines: LogLines<NecromancerEvent["type"]> = {
  soulReleased: (event, { who, line, tile }) =>
    line(event.playerId, `👻 A alma de ${who(event.playerId)} ficou na ${tile(event.tile)}`),
  deadRaised: (event, { who, line }) =>
    line(event.playerId, `💀 ${who(event.playerId)} ergueu ${skeletons(event.dead.length)}`),
  deadCrumbled: (event, { who, line }) =>
    line(
      event.owner,
      event.ids.length === 1
        ? `💀 Um esqueleto de ${who(event.owner)} virou pó`
        : `💀 ${skeletons(event.ids.length)} de ${who(event.owner)} viraram pó`,
    ),
  deadMarched: () => null,
  deadDuel: (event, { who, line }) =>
    line(
      event.playerId,
      event.won
        ? `🎲 ${who(event.playerId)} quebrou um esqueleto de ${who(event.owner)} (${event.dice[0]} contra ${event.dice[1]})`
        : `🎲 ${who(event.playerId)} perdeu o duelo para um esqueleto de ${who(event.owner)} (${event.dice[0]} contra ${event.dice[1]})`,
    ),
  plagueCaught: (event, { who, line }) =>
    line(
      event.playerId,
      event.from
        ? `☣️ ${who(event.from)} passou a Praga para ${who(event.playerId)}`
        : `☣️ ${who(event.playerId)} pegou a Praga por ${rounds(event.rounds)}`,
    ),
  plagueEnded: (event, { who, line }) => line(event.playerId, `☣️ ${who(event.playerId)} está curado da Praga`),
  necromancerReborn: (event, { who, line, tile }) =>
    line(event.playerId, `💀 ${who(event.playerId)} renasceu em um esqueleto na ${tile(event.to)}`),
  bodySwapped: (event, { who, line, tile }) =>
    line(event.playerId, `💀 ${who(event.playerId)} trocou de corpo e acordou na ${tile(event.to)}`),
  graveHandsRose: (event, { who, line }) =>
    line(
      event.playerId,
      event.dragged.length > 0
        ? `🦴 As Mãos da Cova arrastaram ${event.dragged.map(({ playerId }) => who(playerId)).join(", ")} até uma armadilha`
        : "🦴 As Mãos da Cova não pegaram ninguém",
    ),
  colossusRose: (event, { who, line }) =>
    line(event.playerId, `🦴 ${who(event.playerId)} subiu no ombro do Colosso de Ossos por ${rounds(event.rounds)}`),
  colossusFell: (event, { who, line }) => line(event.playerId, `🦴 O Colosso de ${who(event.playerId)} desmoronou`),
  nightOfDeadFell: (event, { who, line }) =>
    line(event.playerId, `🌑 A Noite dos Mortos de ${who(event.playerId)} caiu por ${rounds(event.rounds)}`),
  nightOfDeadEnded: (event, { line }) => line(event.playerId, "🌑 A Noite dos Mortos acabou"),
};
