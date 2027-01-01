import type { MorwenEvent } from "@/game/domain/characters/morwen/types";
import { AIM_WARDS } from "./abilities";
import { BEAST_TEXT, HARM_TEXT, WOLF_TEXT } from "../morwenText";
import { plural, type LogLines } from "./lines";

const tiles = (count: number) => plural(count, "casa", "casas");

/** Morwen's beasts, doll and shapes. */
export const morwenLines: LogLines<MorwenEvent["type"]> = {
  wolfSummoned: (event, { who, line }) =>
    line(
      event.playerId,
      `🐺 ${WOLF_TEXT[event.form]} de ${who(event.playerId)} saiu à caça${event.preyId ? ` de ${who(event.preyId)}` : ""}`,
    ),
  wolfTurned: (event, { who, line }) =>
    event.preyId ? line(event.owner, `🐺 O lobo agora está atrás de ${who(event.preyId)}`) : null,
  wolfBit: (event, { who, line }) =>
    line(event.by, `🐺 O lobo mordeu ${who(event.playerId)} e o arrastou ${tiles(event.path.length)} para trás`),
  wolfRepelled: (event, { who, line }) =>
    event.ward === "susanoo"
      ? line(event.by, `🐺 O lobo saltou sobre ${who(event.playerId)} e levou um soco do Susanoo`)
      : line(event.by, `🐺 O lobo atacou ${who(event.playerId)}, mas não funcionou: ${AIM_WARDS[event.ward]}`),
  wolfSated: (event, { who, line }) => line(event.owner, `🐺 Alimentado, o lobo deixou ${who(event.playerId)} em paz`),
  beastFed: (event, { who, line }) =>
    line(
      event.playerId,
      `${BEAST_TEXT[event.beast].emoji} ${who(event.playerId)} alimentou ${BEAST_TEXT[event.beast].the} (${event.energy} de energia)`,
    ),
  spiderSummoned: (event, { who, line }) =>
    line(event.playerId, `🕷️ A aranha de ${who(event.playerId)} prendeu ${event.targetIds.map(who).join(" e ")}`),
  spiderlingTied: (event, { who, line }) =>
    line(event.playerId, `🕷️ O filhote de aranha amarrou ${who(event.targetId)} na teia`),
  spiderlingLeft: (event, { who, line }) => line(event.owner, `🕷️ O filhote de aranha soltou ${who(event.targetId)}`),
  webTugged: (event, { who, line }) =>
    line(event.owner, `🕷️ ${who(event.by)} andou e a teia puxou ${who(event.playerId)} ${tiles(event.path.length)}`),
  webYanked: (event, { line }) => line(event.owner, `🕷️ A aranha puxou a teia: ${tiles(event.tiles)} para trás`),
  frogsSummoned: (event, { who, line }) =>
    line(
      event.playerId,
      `🐸 ${event.frogs[0]?.cub ? "Girino" : event.frogs.length > 1 ? "Sapos" : "Sapo"} de ${who(event.playerId)} na casa ${event.frogs.map(({ tile }) => tile).join(" e na ")}`,
    ),
  frogSwallowed: (event, { who, line, tile }) =>
    line(
      event.owner,
      event.path
        ? `🐸 O sapo puxou ${who(event.playerId)} com a língua e o engoliu`
        : `🐸 O sapo da ${tile(event.tile)} engoliu ${who(event.playerId)}`,
    ),
  frogSpat: (event, { who, line }) =>
    line(event.owner, `🐸 O sapo cuspiu ${who(event.playerId)} ${tiles(event.path.length)} para trás`),
  frogIgnited: (event, { line, tile }) => line(event.owner, `🔥 O sapo da ${tile(event.tile)} pegou fogo`),
  frogFled: (event, { line, tile }) => line(event.owner, `🐸 O sapo em chamas fugiu para a ${tile(event.to)}`),
  frogsDoused: (event, { who, line }) =>
    line(
      event.playerId,
      `🪄 ${who(event.playerId)} arrancou o fogo ${event.beastIds.length > 1 ? "dos sapos" : "do sapo"}`,
    ),
  beastLeft: (event, { line }) =>
    line(
      event.owner,
      event.burnt
        ? "🔥 O sapo virou cinzas"
        : event.snapped
          ? "🕷️ O fio arrebentou e a aranha foi embora"
          : `${BEAST_TEXT[event.beast].emoji} ${BEAST_TEXT[event.beast].name} foi embora`,
    ),
  omenAsked: () => null,
  dollStruck: (event, { who, line }) =>
    line(
      event.playerId,
      `🪡 Boneco de Vodu: ${who(event.targetId)} sofreu ${HARM_TEXT[event.harm]} no lugar de ${who(event.playerId)}`,
    ),
  dollFailed: (event, { who, line }) =>
    line(
      event.playerId,
      `🪡 O Boneco de Vodu não pegou ${who(event.targetId)}: ${who(event.playerId)} sofre ${HARM_TEXT[event.harm]}`,
    ),
  dollReturned: (event, { who, line }) =>
    line(event.playerId, `🪡 O Boneco de Vodu voltou para ${who(event.playerId)}`),
  portalBarred: (event, { who, line }) =>
    line(event.playerId, `${BEAST_TEXT[event.beast].emoji} ${who(event.playerId)} não conseguiu entrar no portal`),
  beastWhistled: (event, { who, line }) =>
    line(event.playerId, `${who(event.playerId)} assobiou para ${BEAST_TEXT[event.beast].the}`),
  morwenShifted: (event, { who, line }) =>
    line(
      event.playerId,
      `${BEAST_TEXT[event.form].emoji} ${who(event.playerId)} virou ${BEAST_TEXT[event.form].name.toLowerCase()}`,
    ),
  morwenLeapt: (event, { who, line, tile }) =>
    line(event.playerId, `🐸 ${who(event.playerId)} saltou para a ${tile(event.to)}`),
  morwenClung: (event, { who, line }) =>
    line(event.playerId, `🕷️ ${who(event.playerId)} se grudou em ${who(event.targetId)}`),
  morwenTowed: (event, { who, line }) =>
    line(
      event.playerId,
      `🕷️ ${who(event.targetId)} levou ${who(event.playerId)} junto por ${tiles(event.path.length)}`,
    ),
  clingEnded: (event, { who, line }) => line(event.playerId, `🕷️ ${who(event.playerId)} se soltou`),
  crimsonMoonRose: (event, { who, line }) =>
    line(event.playerId, `🌕 A Lua Carmesim nasceu: nada atinge ${who(event.playerId)}`),
  crimsonMoonSet: (event, { line }) => line(event.playerId, "🌕 A Lua Carmesim se pôs"),
};
