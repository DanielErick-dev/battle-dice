import type { CopyEntries } from "./types";

/** Bjorn's cards: Double Impact, the ice crystals and the Glacial Weight. */
export const bjornCardsCopy = {
  doubleImpact: { title: "IMPACTO DUPLO!", tone: "text-sky-200", subtitle: () => "O próximo atropelo joga o dobro" },
  crystalsRaised: {
    title: "SOCO SÍSMICO GLACIAL!",
    tone: "text-sky-200",
    subtitle: ({ count }) => `${count ?? 0} cristais de gelo brotaram à frente dos rivais`,
  },
  crystalShattered: {
    title: "CRISTAL DE GELO!",
    tone: "text-sky-300",
    subtitle: ({ count }, name) => `${name} foi arremessado ${count ?? 0} casas para trás`,
  },
  moveDebt: {
    title: "PESO GLACIAL!",
    tone: "text-sky-200",
    subtitle: ({ count }, name) => `−${count ?? 0} nos próximos dados de ${name}`,
  },
  debtPaid: {
    title: "PESO GLACIAL",
    tone: "text-sky-300",
    subtitle: ({ count }) => `O gelo comeu ${count ?? 0} casas do dado`,
  },
} satisfies CopyEntries;
