import type { TileEffectView } from "../../../model/matchView";
import { BEAST_TEXT, HARM_TEXT, WOLF_TEXT } from "../../morwenText";
import type { Copy, CopyEntries } from "./types";

const CRIMSON = "text-red-400";

const tiles = (count = 0) => (count === 1 ? "1 casa" : `${count} casas`);

/** What each of Morwen's events puts on the banner. */
function copyOf({ beast }: TileEffectView): Copy {
  const {
    act,
    form = "grown",
    count,
    otherName = "alguém",
    harm = "trap",
    ward,
  } = beast ?? { act: "beastLeft" as const };
  const kind = beast?.beast ?? "wolf";
  const say = (title: string, subtitle: (name: string) => string, tone = CRIMSON): Copy => ({
    title,
    tone,
    subtitle: (_, name) => subtitle(name),
  });
  switch (act) {
    case "wolfSummoned":
      return say(
        form === "grown" ? "O LOBO FOI SOLTO!" : `${WOLF_TEXT[form].toUpperCase()}!`,
        () => `A presa é ${otherName}`,
      );
    case "wolfBit":
      return say("MORDIDA!", (name) => `O lobo arrasta ${name} ${tiles(count)} para trás`);
    case "wolfRepelled":
      if (ward === "susanoo")
        return say("SOCO DO SUSANOO!", (name) => `O Susanoo de ${name} jogou o lobo para longe`, "text-red-400");
      return say("BLOQUEADO!", (name) => `O lobo não conseguiu morder ${name}`, "text-sky-300");
    case "wolfSated":
      return say("LOBO SATISFEITO", (name) => `De barriga cheia, ele deixa ${name} em paz`, "text-pink-300");
    case "beastFed":
      return say(
        "FERA ALIMENTADA",
        (name) => `${name} deu ${count ?? 0} de energia para ${BEAST_TEXT[kind].the}`,
        "text-pink-300",
      );
    case "spiderSummoned":
      return say("PRESOS NA TEIA!", () =>
        beast?.otherName
          ? `${beast.name} e ${beast.otherName} estão amarrados`
          : `${beast?.name ?? "Alguém"} está preso`,
      );
    case "spiderlingTied":
      return say("MAIS UM NA TEIA!", (name) => `O filhote amarrou ${name}`);
    case "webTugged":
      return say("PUXADO PELA TEIA!", (name) => `${otherName} levou ${name} junto`);
    case "webYanked":
      return say("A ARANHA PUXA O FIO!", () => `Os presos voltam ${tiles(count)}`);
    case "frogsSummoned":
      return say(beast?.cub ? "UM GIRINO!" : "SAPO NA ESTRADA!", () => `Boca aberta na casa ${beast?.tile ?? "?"}`);
    case "frogSwallowed":
      return say("ENGOLIDO!", (name) => `${name} foi parar na barriga do sapo`);
    case "frogSpat":
      return say("CUSPIDO!", (name) => `${name} volta ${tiles(count)}`);
    case "frogIgnited":
      return say("SAPO EM CHAMAS!", () => `O fogo da casa ${beast?.tile ?? "?"} pegou o sapo`, "text-orange-400");
    case "frogsDoused":
      return say("FOGO ARRANCADO!", (name) => `${name} salvou o sapo das chamas`);
    case "beastLeft":
      return say("VIROU CINZAS", () => "O sapo não resistiu ao fogo", "text-orange-300");
    case "dollStruck":
      return say("BONECO DE VODU!", () => `${otherName} sofre ${HARM_TEXT[harm]} no lugar dela`);
    case "dollFailed":
      return say(
        "BLOQUEADO!",
        (name) => `A proteção de ${otherName} segurou: ${name} sofre ${HARM_TEXT[harm]}`,
        "text-sky-300",
      );
    case "dollReturned":
      return say("BONECO DE VODU PRONTO", (name) => `${name} pode espetar alguém de novo`);
    case "portalBarred":
      return say("PORTAL FECHADO!", (name) =>
        kind === "spider" ? `A teia não deixa ${name} entrar` : `O lobo não larga ${name}`,
      );
    case "beastWhistled":
      return say("ASSOBIO!", (name) => `${name} chama ${BEAST_TEXT[kind].the}`);
    case "morwenShifted":
      return say("METAMORFOSE!", (name) => `${name} vira ${BEAST_TEXT[kind].name.toLowerCase()}`);
    case "morwenClung":
      return say("GRUDADA!", (name) => `${name} vai junto com ${otherName} por ${count ?? 0} rodadas`);
    case "crimsonMoonRose":
      return say("LUA CARMESIM!", (name) => `Nada atinge ${name} por ${count ?? 0} rodadas`);
    case "crimsonMoonSet":
      return say("A LUA SE PÕE", (name) => `${name} volta a ser atingida`, "text-red-200");
    default:
      return say("MORWEN", (name) => name);
  }
}

export const morwenCopy = { beast: copyOf } satisfies CopyEntries;
