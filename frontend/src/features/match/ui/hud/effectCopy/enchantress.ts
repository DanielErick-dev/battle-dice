import { ABILITY_TEXT } from "@/features/shared/text/abilityText";
import { cardName } from "../../cards/cardText";
import type { CopyEntries } from "./types";

const ROSE = "text-rose-400";

/** The Crimson Enchantress's charm, love and dances. */
export const enchantressCopy = {
  charmed: {
    title: "ENCANTADO!",
    tone: ROSE,
    subtitle: ({ count = 0, love }, name) =>
      `${name} caiu no encanto de ${love?.otherName ?? "alguém"}: ${count} ${count === 1 ? "rodada" : "rodadas"}`,
  },
  charmFaded: {
    title: "ENCANTO DESFEITO",
    tone: "text-rose-200",
    subtitle: ({ love }, name) => (love?.broken ? `O Elixir da Vida libertou ${name}` : `${name} voltou a si`),
  },
  loveRefused: {
    title: "VOCÊ NÃO PODE ATACAR QUEM AMA!",
    tone: ROSE,
    subtitle: ({ love, count = 0 }, name) => {
      const thrown = love?.cardId
        ? cardName(love.cardId)
        : love?.ability
          ? ABILITY_TEXT[love.ability].name
          : "O ataque";
      return `${thrown}${love?.otherName ? ` de ${love.otherName}` : ""} se perdeu${count ? ` · ${name} ganha ${count} de energia` : ""}`;
    },
  },
  loveShieldStruck: {
    title: "ESCUDO DE AMOR!",
    tone: ROSE,
    subtitle: ({ love }, name) =>
      love?.otherName ? `${love.otherName} levou o golpe no lugar de ${name}` : `O ataque contra ${name} foi bloqueado`,
  },
  crimsonBall: {
    title: "BAILE CARMESIM!",
    tone: ROSE,
    subtitle: ({ count = 0, love }) =>
      love?.grand
        ? `Grande Baile: ${count} ${count === 1 ? "rival dança" : "rivais dançam"} ao som dela`
        : `${count} ${count === 1 ? "encantado dança" : "encantados dançam"} ao som dela`,
  },
  waltz: {
    title: "VALSA FORÇADA!",
    tone: ROSE,
    subtitle: ({ love }, name) => `${name} e ${love?.otherName ?? "outro encantado"} trocam de lugar`,
  },
  heartBorrowed: {
    title: "CORAÇÃO EMPRESTADO!",
    tone: ROSE,
    subtitle: ({ count = 0, love }, name) => `${name} tira ${count} de energia de ${love?.otherName ?? "um encantado"}`,
  },
} satisfies CopyEntries;
