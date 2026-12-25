import { DEBT_PUSH } from "@/game/domain/cards/hellDebt";
import type { CopyEntries } from "./types";

/** Hell's Debt: the soul marked, and each wound it pays. */
export const hellDebtCopy = {
  soulMarked: {
    title: "DÍVIDA DO INFERNO!",
    tone: "text-orange-400",
    subtitle: ({ count = 0 }, name) =>
      `A alma de ${name} foi marcada: ${count === 1 ? "1 castigo" : `${count} castigos`} a pagar, um por turno`,
  },
  soulPaid: {
    title: "A ALMA PAGA!",
    tone: "text-orange-400",
    subtitle: ({ debt }, name) => {
      if (!debt) return name;
      const rest = debt.left === 0 ? "dívida quitada" : `faltam ${debt.left}`;
      if (debt.spared) return `${name} não tem o que pagar: recua ${DEBT_PUSH} casas (${rest})`;
      if (debt.wound === "energy") return `${name} perde ${debt.energyLost} de energia (${rest})`;
      return `${name} perde ${debt.wound === "card" ? "1 carta" : "a próxima vez"} (${rest})`;
    },
  },
} satisfies CopyEntries;
