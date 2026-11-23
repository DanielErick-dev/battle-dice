import type { CopyEntries } from "./types";

/** Seraphiel's Echo and both decks' cards. */
export const seraphCardsCopy = {
  echoReady: { title: "ECO CELESTIAL!", tone: "text-amber-200", subtitle: () => "Duplique uma bênção ou carta do Céu" },
  echoed: { title: "ECO CELESTIAL!", tone: "text-amber-200", subtitle: (_, name) => `${name} duplicou um dom do Céu` },
  pillarRaised: {
    title: "PILAR DE LUZ SAGRADA!",
    tone: "text-amber-100",
    subtitle: () => "+2 em toda rolagem enquanto durar uma bênção",
  },
  seraphJudgment: { title: "JUÍZO DO SERAFIM!", tone: "text-amber-200", subtitle: () => "As bênçãos do Céu dobram" },
  desecrated: {
    title: "PROFANAÇÃO CELESTIAL!",
    tone: "text-red-400",
    subtitle: ({ count }, name) => `${count ?? 0} cartas do Céu de ${name} viraram cinza`,
  },
  ashAura: {
    title: "AURA DE CINZAS!",
    tone: "text-red-400",
    subtitle: ({ count }) => `${count ?? 0} rivais queimados pelo Inferno`,
  },
  apocalypseFall: {
    title: "QUEDA DO APOCALIPSE!",
    tone: "text-red-500",
    subtitle: ({ count }) => `${count ?? 0} rivais arrastados para o Inferno`,
  },
  hellGate: { title: "PORTAL INFERNAL!", tone: "text-red-400", subtitle: () => "Quem parar aqui cai no Inferno" },
} satisfies CopyEntries;
