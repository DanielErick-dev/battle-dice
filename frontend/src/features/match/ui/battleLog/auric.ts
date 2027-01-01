import { plural, type LogLines } from "./lines";

/** Auric: the water, its whirlpools and the Sea Dragon. */
export const auricLines: LogLines<
  | "tilesFlooded"
  | "whirlpoolPulled"
  | "tideSurfed"
  | "playerSoaked"
  | "tideToll"
  | "currentReversed"
  | "tunnelDived"
  | "leviathanLeapt"
  | "delugeCleansed"
> = {
  tilesFlooded: (event, { who, line }) =>
    line(
      event.playerId,
      `${who(event.playerId)} alagou ${plural(event.tiles.length, "casa", "casas")}${event.cleansed.length > 0 ? `, lavando ${plural(event.cleansed.length, "feitiço", "feitiços")}` : ""}`,
    ),
  whirlpoolPulled: (event, { who, line }) =>
    line(
      event.playerId,
      `Um redemoinho de ${who(event.playerId)} puxou ${event.pulled.map(who).join(", ")} para a água`,
    ),
  tideSurfed: (event, { who, line }) =>
    line(event.playerId, `${who(event.playerId)} surfou ${plural(event.path.length, "casa", "casas")} na correnteza`),
  playerSoaked: (event, { who, line }) =>
    line(event.playerId, `${who(event.playerId)} ficou encharcado: o próximo dado sai pela metade`),
  tideToll: (event, { who, line }) =>
    line(event.playerId, `${who(event.from)} pagou o pedágio da maré a ${who(event.playerId)}`),
  currentReversed: (event, { who, line }) =>
    line(
      event.playerId,
      `${who(event.playerId)} inverteu a correnteza por ${plural(event.rounds, "rodada", "rodadas")}`,
    ),
  tunnelDived: (event, { who, line, tile }) =>
    line(event.playerId, `${who(event.playerId)} mergulhou na ${tile(event.from)} e emergiu na ${tile(event.to)}`),
  leviathanLeapt: (event, { who, line }) =>
    line(
      event.playerId,
      `O Dragão Marinho de ${who(event.playerId)} saltou: ${plural(event.victims.length, "rival perde", "rivais perdem")} a vez`,
    ),
  delugeCleansed: (event, { who, line }) =>
    line(
      event.playerId,
      `O Dilúvio de ${who(event.playerId)} lavou ${plural(event.tiles.length, "casa", "casas")} do tabuleiro`,
    ),
};
