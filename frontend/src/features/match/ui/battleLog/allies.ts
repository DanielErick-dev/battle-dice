import { plural, type LogLines } from "./lines";

/** The cards played for a teammate. */
export const alliesLines: LogLines<"breathShared" | "battleCried"> = {
  breathShared: (event, { who, line }) => {
    const turn = event.freed ? " e uma vez perdida de volta" : "";
    return line(
      event.playerId,
      `${who(event.playerId)} deu ${event.energy} de energia${turn} a ${who(event.targetId)}`,
    );
  },
  battleCried: (event, { who, line }) =>
    line(
      event.playerId,
      `${who(event.playerId)} animou o time: +${event.bonus} na próxima rolagem de ${plural(event.targetIds.length, "jogador", "jogadores")}`,
    ),
};
