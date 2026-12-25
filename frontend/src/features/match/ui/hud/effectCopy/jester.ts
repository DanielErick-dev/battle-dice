import {
  ALL_IN_JACKPOT_STOLEN,
  BLUFF_BACK,
  COIN_BACK,
  ROULETTE_BACK,
  ROULETTE_PUSH,
} from "@/game/domain/characters/jester/cards";
import type { RouletteColour } from "@/game/domain/characters/jester/types";
import { CARD_GAMBLE_JACKPOT } from "@/game/domain/characters/jester/cardGamble";
import { cardText } from "../../cards/cardText";
import type { TileEffectView } from "../../../model/matchView";
import type { Copy, CopyEntries } from "./types";

/** Card Gamble's verdict: what the die of fortune showed, and which way it went. */
function gambleCopy({ gamble }: TileEffectView): Copy {
  const value = gamble?.value ?? 0;
  if (gamble?.allIn) {
    if (value >= CARD_GAMBLE_JACKPOT) {
      return {
        title: "JACKPOT!",
        tone: "text-fuchsia-300",
        subtitle: () => `Tirou ${value}: as ${ALL_IN_JACKPOT_STOLEN} melhores cartas de cada oponente e energia cheia`,
      };
    }
    return gamble.won
      ? { title: "ALL-IN!", tone: "text-amber-300", subtitle: () => `Tirou ${value}: 1 carta de cada oponente` }
      : { title: "QUEBROU A BANCA!", tone: "text-rose-400", subtitle: () => `Tirou ${value}: paga 1 carta a cada um` };
  }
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

const colourName = (colour: RouletteColour | undefined) => (colour === "black" ? "preto" : "vermelho");

/** The Jester's Card Gamble and cards. */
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
  coinToss: { title: "CARA OU COROA?", tone: "text-amber-200", subtitle: () => "A moeda está no ar..." },
  coinLanded: ({ coin }) =>
    coin?.heads
      ? {
          title: "CARA!",
          tone: "text-amber-300",
          subtitle: () => `+${coin.gained} de energia e pode jogar outra carta`,
        }
      : { title: "COROA!", tone: "text-rose-400", subtitle: () => `Recua ${COIN_BACK} casas` },
  luckRigged: ({ rigged }) => ({
    title: "CARTA MARCADA!",
    tone: "text-amber-300",
    subtitle: () =>
      rigged === undefined ? "O próximo dado da sorte não perde" : `O ${rigged} do dado virou ${CARD_GAMBLE_JACKPOT}`,
  }),
  rouletteSpin: ({ roulette }) => ({
    title: "ROLETA!",
    tone: "text-amber-200",
    subtitle: (_, name) => `${name} apostou no ${colourName(roulette?.colour)}`,
  }),
  rouletteLanded: ({ roulette }) => {
    const { colour, won } = roulette ?? { colour: "red" as const, won: false };
    const came = won ? colour : colour === "red" ? "black" : "red";
    const title = came === "red" ? "DEU VERMELHO!" : "DEU PRETO!";
    return won
      ? {
          title,
          tone: "text-amber-300",
          subtitle: () => `Quem está em casa ${came === "red" ? "par" : "ímpar"} recua ${ROULETTE_PUSH}`,
        }
      : { title, tone: "text-rose-400", subtitle: (_, name) => `${name} errou e recua ${ROULETTE_BACK} casas` };
  },
  bluffCalled: ({ bluff }) => ({
    title: "ERA BLEFE!",
    tone: "text-fuchsia-300",
    subtitle: (_, name) => {
      if (bluff?.penalty === "card") return `A carta falhou: ${name} entrega uma da mão`;
      if (bluff?.penalty === "energy") return `A carta falhou: ${name} perde ${bluff.lost} de energia`;
      return `A carta falhou: ${name} recua ${BLUFF_BACK} casas`;
    },
  }),
  forged: ({ forged }) => ({
    title: "FALSIFICAÇÃO!",
    tone: "text-fuchsia-300",
    subtitle: () => (forged ? `${cardText(forged).name} virou uma carta da mesma raridade` : ""),
  }),
} satisfies CopyEntries;
