import { CARD_GAMBLE_JACKPOT } from "@/game/domain/characters/jester/cardGamble";
import { cardText } from "../../cards/cardText";
import type { TileEffectView } from "../../../model/matchView";
import type { Copy, CopyEntries } from "./types";

/** Card Gamble's verdict: what the die of fortune showed, and which way it went. */
function gambleCopy({ gamble }: TileEffectView): Copy {
  const value = gamble?.value ?? 0;
  if (gamble?.fortune) {
    return {
      title: "LANCE DA SORTE!",
      tone: "text-amber-300",
      subtitle: () => `Tirou ${value}: +${value} ${value === 1 ? "carta" : "cartas"} na mão`,
    };
  }
  if (value >= CARD_GAMBLE_JACKPOT) {
    return { title: "JACKPOT!", tone: "text-fuchsia-300", subtitle: () => `Tirou ${value}: atrás das cartas épicas!` };
  }
  return gamble?.won
    ? { title: "SORTE GRANDE!", tone: "text-amber-300", subtitle: () => `Tirou ${value}: a sorte sorriu` }
    : { title: "AZAR!", tone: "text-rose-400", subtitle: () => `Tirou ${value}: perdeu uma carta` };
}

/** The Jester's Card Gamble. */
export const jesterCopy = {
  gamble: gambleCopy,
  gambleEnergy: ({ gambleEnergy }) => {
    const { amount, won } = gambleEnergy ?? { amount: 0, won: false };
    return won
      ? {
          title: "ENERGIA APOSTADA!",
          tone: "text-amber-300",
          subtitle: (_, name) => `${name} ganhou ${amount} de energia`,
        }
      : {
          title: "ENERGIA PERDIDA!",
          tone: "text-rose-400",
          subtitle: (_, name) => `${name} perdeu ${amount} de energia`,
        };
  },
  forged: ({ forged }) => ({
    title: "FALSIFICAÇÃO!",
    tone: "text-fuchsia-300",
    subtitle: () => (forged ? `${cardText(forged).name} virou uma carta da mesma raridade` : ""),
  }),
} satisfies CopyEntries;
