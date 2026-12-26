import { FROG_SPIT, MAX_FROGS } from "@/game/domain/characters/morwen/frog";
import { WALL_HP } from "@/game/domain/characters/tenzai/elements";
import { FLESH_PUSH } from "@/game/domain/characters/scribe/seals";
import { FLAME_ENERGY, FLAME_PUSH, FLAME_TILES } from "@/game/domain/characters/kage/flames";
import { GHOST_ENERGY } from "@/game/domain/characters/warden/specters";
import { WINTER_PICKS } from "@/game/domain/characters/fairy/winter";
import { ENCHANT_ADVANCE, ENCHANT_FREEZE } from "@/game/domain/characters/fairy/snow";
import type { SealKind, SpecterKind } from "@/game/domain/types";

/** One thing to place on a tile: what it's called, what it does, its badge colour (class and hex), its tag on the board. */
export interface PlacementStep {
  name: string;
  effect: string;
  tone: string;
  color: string;
  tag: string;
}

/** Blood and Ash Seals, by kind: only their writer knows which is which. */
export const SEAL_TEXT: Readonly<Record<SealKind, PlacementStep>> = {
  flesh: {
    name: "Selo de Carne",
    effect: `Quem parar volta ${FLESH_PUSH} casas e tem uma carta envenenada`,
    tone: "bg-rose-700",
    color: "#be123c",
    tag: "Carne",
  },
  ash: {
    name: "Selo de Cinza",
    effect: "Blefe: quem parar (ou a água que o lavar) te dá tinta e energia",
    tone: "bg-stone-500",
    color: "#78716c",
    tag: "Cinza",
  },
};

/** The Shadow Warden's traps, by kind: only he sees them. */
export const SPECTER_TEXT: Readonly<Record<SpecterKind, PlacementStep>> = {
  shadow: {
    name: "Armadilha das Sombras",
    effect: `Quem passar perde 1 carta e ${GHOST_ENERGY} de energia para você`,
    tone: "bg-violet-700",
    color: "#6d28d9",
    tag: "Sombra",
  },
  eclipse: {
    name: "Armadilha do Eclipse",
    effect: "Quem passar perde a vez e te dá +1 de carga",
    tone: "bg-indigo-800",
    color: "#3730a3",
    tag: "Eclipse",
  },
};

/** The Sunken Kingdom's one tile flooded at will each turn. */
export const FLOOD_STEP: PlacementStep = {
  name: "Casa alagada",
  effect: "Quem parar nela tem o próximo dado cortado pela metade",
  tone: "bg-cyan-600",
  color: "#0891b2",
  tag: "Água",
};

/** Eternal Flames: one black fire per tile picked. */
export const FLAME_STEPS: readonly PlacementStep[] = Array.from({ length: FLAME_TILES }, (_, index) => ({
  name: `Chama negra ${index + 1}`,
  effect: `Quem parar perde ${FLAME_ENERGY} de energia e volta ${FLAME_PUSH} casas`,
  tone: "bg-red-700",
  color: "#b91c1c",
  tag: `Chama ${index + 1}`,
}));
/** Eternal Winter: one tile frozen per pick. */
export const FROST_STEPS: readonly PlacementStep[] = Array.from({ length: WINTER_PICKS }, (_, index) => ({
  name: `Gelo ${index + 1}`,
  effect: `Igual à neve: o oponente fica preso ${ENCHANT_FREEZE} rodadas, você avança ${ENCHANT_ADVANCE}`,
  tone: "bg-sky-500",
  color: "#0ea5e9",
  tag: `Gelo ${index + 1}`,
}));

/** Morwen's frogs: one tile per frog. */
export const FROG_STEPS: readonly PlacementStep[] = Array.from({ length: MAX_FROGS }, (_, index) => ({
  name: `Sapo ${index + 1}`,
  effect: `Engole quem passar: perde a próxima vez e é cuspido ${FROG_SPIT} casas atrás`,
  tone: "bg-lime-700",
  color: "#65a30d",
  tag: `Sapo ${index + 1}`,
}));

/** Zarek's Void stealing a spell on the board. */
export const VOID_SEIZE_STEP: PlacementStep = {
  name: "Casa a absorver",
  effect: "Fogo, neve, gelo, selo ou aparição de outro: vai para o Vazio e a casa vira armadilha roxa",
  tone: "bg-violet-600",
  color: "#8b5cf6",
  tag: "Vazio",
};

/** Where the Void sets down what it holds: a harm opens a rift right after the tile, a spell lands on it. */
export function voidReleaseStep(name: string, harm: boolean, doubled: boolean): PlacementStep {
  return {
    name: harm ? "Fenda" : "Casa",
    effect: harm
      ? `Uma casa nova (${name}${doubled ? ", dobrada" : ""}) abre logo depois desta; no inferno, marca esta casa`
      : `${name[0]?.toUpperCase() ?? ""}${name.slice(1)} pousa aqui e passa a ser seu`,
    tone: "bg-violet-600",
    color: "#8b5cf6",
    tag: harm ? "Fenda" : "Vazio",
  };
}

export const WALL_STEP: PlacementStep = {
  name: "Casa da muralha",
  effect: `Ninguém além de você passa até as rolagens que baterem nela somarem ${WALL_HP}`,
  tone: "bg-amber-700",
  color: "#b45309",
  tag: "Muralha",
};
