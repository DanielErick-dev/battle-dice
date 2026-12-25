import { DEBT_PUSH, type HellWound } from "@/game/domain/cards/hellDebt";
import { plural, type LogLines } from "./lines";

const PAID: Readonly<Record<HellWound, (energy: number) => string>> = {
  card: () => "1 carta",
  energy: (energy) => `${energy} de energia`,
  turn: () => "a próxima vez",
};

export const hellDebtLines: LogLines<"soulMarked" | "soulPaid"> = {
  soulMarked: (event, { who, line }) =>
    line(
      event.by,
      `${who(event.by)} marcou a alma de ${who(event.playerId)}: ${plural(event.wounds.length, "castigo", "castigos")} do Inferno a pagar`,
    ),
  soulPaid: (event, { who, line }) => {
    const paid = event.spared
      ? `não tinha o que pagar e recuou ${DEBT_PUSH} casas`
      : `perdeu ${PAID[event.wound](event.energyLost)}`;
    const rest = event.left > 0 ? `faltam ${event.left}` : "dívida quitada";
    return line(event.playerId, `Dívida do Inferno: ${who(event.playerId)} ${paid} (${rest})`);
  },
};
