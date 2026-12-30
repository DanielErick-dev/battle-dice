import { ABILITY_TEXT } from "@/features/shared/text/abilityText";
import { GHOST_ENERGY } from "@/game/domain/characters/warden/specters";
import type { TileEffectView } from "../../../model/matchView";
import type { Copy, CopyEntries } from "./types";

const abilityName = ({ ability }: TileEffectView) => (ability ? ABILITY_TEXT[ability.id].name : "");

/** A shadow trap that bit someone. */
function specterCopy({ specter }: TileEffectView): Copy {
  if (specter?.kind === "eclipse") {
    return {
      title: "ARMADILHA DO ECLIPSE!",
      tone: "text-indigo-300",
      subtitle: (_, name) => `${name} perde a vez · o Guardião ganha +1 de carga`,
    };
  }
  return {
    title: "ARMADILHA DAS SOMBRAS!",
    tone: "text-violet-300",
    subtitle: (_, name) => `${name} perdeu 1 carta e ${specter?.energyTaken ?? GHOST_ENERGY} de energia`,
  };
}

/** The Shadow Warden: shadow traps, the dark, stolen faces and his clone. */
export const wardenCopy = {
  specter: specterCopy,
  specterPlanted: {
    title: "ARMADILHA FANTASMA!",
    tone: "text-violet-300",
    subtitle: ({ count }, name) => `${name} armou ${count ?? 0} armadilhas que só ele vê`,
  },
  wardenFaded: {
    title: "SEM RASTRO!",
    tone: "text-slate-300",
    subtitle: ({ count }, name) =>
      `${name} sumiu nas sombras por ${count === 1 ? "1 rodada" : `${count ?? 0} rodadas`}`,
  },
  pocketPicked: {
    title: "MÃO NA SOMBRA!",
    tone: "text-violet-300",
    subtitle: ({ count }, name) => `Alguém passou sem ser visto: ${name} perdeu ${count ?? 0} de energia`,
  },
  wardenRevealed: { title: "SAIU DAS SOMBRAS!", tone: "text-slate-200", subtitle: (_, name) => `${name} está à vista` },
  cloneRaised: {
    title: "CLONE OCO!",
    tone: "text-slate-300",
    subtitle: (_, name) => `${name} deixou um clone no seu lugar e sumiu`,
  },
  cloneShattered: {
    title: "ERA SÓ FUMAÇA!",
    tone: "text-slate-300",
    subtitle: (_, name) => `O clone de ${name} se desfez`,
  },
  faceStolen: (effect) => ({
    title: "ROUBO DE FACE!",
    tone: "text-violet-300",
    subtitle: (_, name) => `${abilityName(effect)} de ${name} foi copiada`,
  }),
  stolenUsed: (effect) => ({
    title: effect.count === 2 ? "FUSÃO DE FACES!" : "FACE ROUBADA!",
    tone: "text-violet-300",
    subtitle: (_, name) => `${name} usou ${abilityName(effect)}${effect.count === 2 ? " em dobro" : ""}`,
  }),
  mirrorArmed: {
    title: "ESPELHO OCO!",
    tone: "text-violet-200",
    subtitle: () => "A próxima habilidade roubada não se gasta",
  },
  eclipse: {
    title: "ECLIPSE DO SEM ROSTO!",
    tone: "text-red-300",
    subtitle: ({ count }) => `${count ?? 0} rivais perderam a carga, cartas e energia`,
  },
} satisfies CopyEntries;
