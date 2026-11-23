import { ASH_ENERGY, ASH_INK, FLESH_PUSH } from "@/game/domain/characters/scribe/seals";
import { PROPHECY_ENERGY } from "@/game/domain/characters/scribe/prophecy";
import type { TileEffectView } from "../../../model/matchView";
import type { Copy, CopyEntries } from "./types";

/** The seal that broke: the Flesh one strikes, the Ash one was a bluff. */
function sealCopy({ seal }: TileEffectView): Copy {
  if (seal?.kind === "ash") {
    return {
      title: "SELO DE CINZA!",
      tone: "text-stone-300",
      subtitle: () => `Era blefe: o Escriba ganha +${ASH_INK} de tinta e +${ASH_ENERGY} de energia`,
    };
  }
  return {
    title: "SELO DE CARNE!",
    tone: "text-rose-500",
    subtitle: (_, name) => `${name} volta ${FLESH_PUSH} casas e uma carta é envenenada`,
  };
}

/** The Flesh Scribe: seals, prophecies and the Poisoned Contract. */
export const scribeCopy = {
  seal: sealCopy,
  sealsWritten: {
    title: "SELOS DE SANGUE E CINZA!",
    tone: "text-rose-400",
    subtitle: () => "Um é verdadeiro, o outro é blefe",
  },
  prophecyWritten: {
    title: "PROFECIA SANGUÍNEA!",
    tone: "text-rose-400",
    subtitle: ({ count }, name) => `${count ?? 2} cláusulas secretas sobre o próximo turno de ${name}`,
  },
  prophecyJudged: ({ count }) =>
    count === 0
      ? {
          title: "A PROFECIA SE DISSIPOU",
          tone: "text-stone-300",
          subtitle: (_, name) => `${name} escapou de todas as cláusulas`,
        }
      : {
          title: (count ?? 0) >= 2 ? "ACERTO DUPLO!" : "PROFECIA CUMPRIDA!",
          tone: "text-rose-500",
          subtitle: (_, name) =>
            `${name} perde ${PROPHECY_ENERGY * Math.min(count ?? 1, 2)} de energia e as cartas ficam mais caras`,
        },
  contractSigned: {
    title: "CONTRATO ENVENENADO!",
    tone: "text-lime-300",
    subtitle: (_, name) => `Dois pergaminhos selados na mão de ${name}: um é falso`,
  },
  cardsPoisoned: {
    title: "VENENO!",
    tone: "text-lime-400",
    subtitle: ({ count }, name) =>
      count === 1 ? `Uma carta de ${name} foi envenenada` : `${count ?? 0} cartas de ${name} foram envenenadas`,
  },
  scrollBroken: ({ count }) =>
    count === 1
      ? { title: "PERGAMINHO VERDADEIRO!", tone: "text-amber-200", subtitle: (_, name) => `${name} rasgou o contrato` }
      : { title: "PERGAMINHO FALSO!", tone: "text-lime-400", subtitle: () => "O veneno se espalha pela mão" },
  poisonBacklash: {
    title: "A CARTA SE VOLTOU!",
    tone: "text-lime-400",
    subtitle: (_, name) => `O veneno virou o efeito contra ${name}`,
  },
  handSpasm: {
    title: "ESPASMO DA MÃO MALDITA!",
    tone: "text-rose-400",
    subtitle: (_, name) => `${name} jogou uma carta sem querer`,
  },
} satisfies CopyEntries;
