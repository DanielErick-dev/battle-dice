import type { BeastKind, DollHarm, Wolf } from "@/game/domain/characters/morwen/types";
import { wolfFood } from "@/game/domain/characters/morwen/wolf";

/** Morwen's beasts and what lies in wait for her, in words (pt-BR). */
export const BEAST_TEXT: Readonly<Record<BeastKind, { name: string; emoji: string; the: string }>> = {
  wolf: { name: "Lobo", emoji: "🐺", the: "o lobo" },
  spider: { name: "Aranha", emoji: "🕷️", the: "a aranha" },
  frog: { name: "Sapo", emoji: "🐸", the: "o sapo" },
};

export const WOLF_TEXT: Readonly<Record<Wolf["form"], string>> = {
  grown: "Lobo",
  twin: "Segundo lobo",
  cub: "Filhote de lobo",
};

export const HARM_TEXT: Readonly<Record<DollHarm, string>> = {
  trap: "a armadilha",
  hiddenTrap: "a armadilha oculta",
  curse: "a maldição",
  skipTurn: "o perde a vez",
  scar: "a marca do Vazio",
  seal: "o selo",
  snow: "a neve",
  blackFire: "o fogo negro",
  scarletFire: "o fogo escarlate",
  water: "a água",
  inverted: "a casa invertida",
};

export const feedLabel = (wolf: Wolf) => `Alimentar (${wolfFood(wolf)} de energia)`;
