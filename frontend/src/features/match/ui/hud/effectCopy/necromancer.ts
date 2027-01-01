import type { TileEffectView } from "../../../model/matchView";
import type { Copy, CopyEntries } from "./types";

const GHOST = "text-teal-300";
const SICK = "text-lime-300";

const rounds = (count = 0) => (count === 1 ? "1 rodada" : `${count} rodadas`);

/** What each of the Necromancer's events puts on the banner. */
function copyOf({ undead }: TileEffectView): Copy {
  const { act, count = 0, otherName, dice = [0, 0], won } = undead ?? { act: "deadCrumbled" as const };
  const say = (title: string, subtitle: (name: string) => string, tone = GHOST): Copy => ({
    title,
    tone,
    subtitle: (_, name) => subtitle(name),
  });
  switch (act) {
    case "soulReleased":
      return say("ALMA PENADA", (name) => `A alma de ${name} ficou presa aqui`);
    case "deadRaised":
      return say("ERGUEI-VOS!", () => (count === 1 ? "1 esqueleto se levanta" : `${count} esqueletos se levantam`));
    case "deadDuel": {
      const score = `${dice[0]} contra ${dice[1]}`;
      if (won === undefined) return say("DUELO COM O MORTO!", (name) => `${name} joga o dado contra o esqueleto`);
      return won
        ? say("ESQUELETO QUEBRADO!", (name) => `${score}: ${name} venceu`, "text-amber-200")
        : say("O MORTO VENCEU!", (name) => `${score}: ${name} vai pegar a Praga`, SICK);
    }
    case "plagueCaught":
      return say(
        "PRAGA!",
        (name) =>
          otherName ? `${otherName} se livrou dela e passou para ${name}` : `${name} está doente por ${rounds(count)}`,
        SICK,
      );
    case "necromancerReborn":
      return say("CORPO RESERVA!", (name) => `${name} acorda em um dos seus mortos`);
    case "bodySwapped":
      return say("TROCA DE CORPO!", (name) => `${name} deixou o corpo antigo para trás`);
    case "graveHandsRose":
      return say("MÃOS DA COVA!", () => (count > 0 ? "Arrastados até a armadilha" : "Não pegaram ninguém"));
    case "colossusRose":
      return say("COLOSSO DE OSSOS!", (name) => `Nenhuma casa ruim toca ${name} por ${rounds(count)}`);
    case "colossusFell":
      return say("O COLOSSO DESMORONA", (name) => `${name} volta ao chão`);
    case "nightOfDeadFell":
      return say("NOITE DOS MORTOS!", () => `A horda corre por ${rounds(count)}`);
    case "nightOfDeadEnded":
      return say("A NOITE ACABA", (name) => `${name} vai acordar no morto mais à frente`);
    default:
      return say("NECROMANTE", (name) => name);
  }
}

export const necromancerCopy = { undead: copyOf } satisfies CopyEntries;
