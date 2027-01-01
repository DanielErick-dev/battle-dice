import type { CopyEntries } from "./types";

const tiles = (count: number | undefined) => (count === 1 ? "1 casa" : `${count ?? 0} casas`);

/** Auric: the water, its whirlpools and the Sea Dragon. */
export const auricCopy = {
  flooded: {
    title: "CASAS ALAGADAS!",
    tone: "text-cyan-300",
    subtitle: ({ count }) => `${tiles(count)} ${count === 1 ? "virou" : "viraram"} água`,
  },
  whirlpool: {
    title: "REDEMOINHO!",
    tone: "text-cyan-300",
    subtitle: ({ count }) =>
      count === 1 ? "1 rival foi puxado para a água" : `${count ?? 0} rivais foram puxados para a água`,
  },
  surfed: {
    title: "NA CORRENTEZA!",
    tone: "text-amber-300",
    subtitle: ({ count }, name) => `${name} surfou ${tiles(count)}`,
  },
  soaked: {
    title: "ENCHARCADO!",
    tone: "text-cyan-200",
    subtitle: ({ count = 1 }, name) => `O próximo dado de ${count > 1 ? `${count} rivais` : name} sai pela metade`,
  },
  tideToll: {
    title: "PEDÁGIO DA MARÉ!",
    tone: "text-amber-300",
    subtitle: (_, name) => `${name} pagou energia e carga ao Auric`,
  },
  currentReversed: {
    title: "CORRENTEZA REVERSA!",
    tone: "text-cyan-300",
    subtitle: ({ count }) => `Por ${count ?? 0} rodadas, quem rolar na água anda para trás`,
  },
  tunnel: {
    title: "TÚNEL DAS CORRENTEZAS!",
    tone: "text-cyan-300",
    subtitle: (_, name) => `${name} mergulhou e emergiu à frente`,
  },
  leviathan: {
    title: "O DRAGÃO MARINHO SALTOU!",
    tone: "text-teal-300",
    subtitle: ({ count }) =>
      count === 1 ? "1 rival fica 1 rodada sem jogar" : `${count ?? 0} rivais ficam 1 rodada sem jogar`,
  },
  deluge: {
    title: "DILÚVIO DO REINO SUBMERSO!",
    tone: "text-amber-300",
    subtitle: ({ count }) => `${tiles(count)} ${count === 1 ? "lavada" : "lavadas"} no tabuleiro inteiro`,
  },
} satisfies CopyEntries;
