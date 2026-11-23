import { plural, type LogLines } from "./lines";

export const bjornLines: LogLines<
  | "untamedUnleashed"
  | "playerTrampled"
  | "doubleImpactReady"
  | "crystalsRaised"
  | "crystalShattered"
  | "crystalsMelted"
  | "moveDebtGained"
  | "moveDebtPaid"
> = {
  doubleImpactReady: (event, { who, line }) =>
    line(event.playerId, `${who(event.playerId)} preparou o Impacto Duplo: o atropelo joga o dobro`),
  crystalsRaised: (event, { who, line }) =>
    line(
      event.playerId,
      `${who(event.playerId)} fez brotar ${plural(event.tiles.length, "cristal", "cristais")} de gelo`,
    ),
  crystalShattered: (event, { who, line }) =>
    line(
      event.playerId,
      `${who(event.playerId)} bateu num cristal de ${who(event.owner)} e voou ${plural(event.path.length, "casa", "casas")} para trás`,
    ),
  crystalsMelted: () => null,
  moveDebtGained: (event, { who, line }) =>
    line(event.playerId, `${who(event.playerId)} ganhou um Peso Glacial de −${event.debt} no dado`),
  moveDebtPaid: (event, { who, line }) =>
    line(
      event.playerId,
      `O Peso Glacial comeu ${plural(event.absorbed, "casa", "casas")} do dado de ${who(event.playerId)}${event.left > 0 ? ` (faltam ${event.left})` : ""}`,
    ),
  untamedUnleashed: (event, { who, line }) =>
    line(event.playerId, `${who(event.playerId)} ficou Indomável por ${plural(event.turns, "turno", "turnos")}`),
  playerTrampled: (event, { who, line }) =>
    line(
      event.by,
      `${who(event.by)} ${event.burning ? "passou em chamas por" : "atropelou"} ${who(event.playerId)} e o mandou ${plural(event.path.length, "casa", "casas")} para trás${event.energyTaken ? `, arrancando ${event.energyTaken} de energia` : ""}`,
    ),
};
