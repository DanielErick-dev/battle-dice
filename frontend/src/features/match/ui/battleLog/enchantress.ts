import { cardName } from "../cards/cardText";
import { ABILITY_TEXT } from "@/features/shared/text/abilityText";
import { plural, type LogLines } from "./lines";

/** The Crimson Enchantress. */
export const enchantressLines: LogLines<
  | "charmed"
  | "charmFaded"
  | "charmFed"
  | "loveRefused"
  | "loveShieldSet"
  | "loveShieldStruck"
  | "crimsonBallDanced"
  | "crimsonBallEnded"
  | "waltzForced"
  | "heartBorrowed"
> = {
  charmed: (event, { who, line }) =>
    line(
      event.by,
      `🌹 ${who(event.playerId)} ficou encantado por ${who(event.by)} (+${plural(event.gained, "rodada", "rodadas")}, ${event.rounds} no total)`,
    ),
  charmFaded: (event, { who, line }) =>
    line(
      event.by,
      event.broken
        ? `🌹 O Elixir da Vida quebrou o encanto de ${who(event.playerId)}`
        : `🌹 O encanto de ${who(event.playerId)} passou`,
    ),
  charmFed: () => null,
  loveRefused: (event, { who, line }) => {
    const thrown = event.cardId
      ? cardName(event.cardId)
      : event.ability
        ? ABILITY_TEXT[event.ability].name
        : "o ataque";
    return line(
      event.targetId,
      `🌹 "Você não pode atacar quem ama": ${thrown} de ${who(event.playerId)} se perdeu${event.energyGained > 0 ? `, e ${who(event.targetId)} ganhou ${event.energyGained} de energia` : ""}`,
    );
  },
  loveShieldSet: () => null,
  loveShieldStruck: (event, { who, line }) =>
    line(
      event.playerId,
      event.redirectedTo
        ? `🌹 Escudo de Amor! O ataque de ${who(event.attackerId)} acertou ${who(event.redirectedTo)} no lugar de ${who(event.playerId)}`
        : `🌹 Escudo de Amor! O ataque de ${who(event.attackerId)} em ${who(event.playerId)} foi bloqueado`,
    ),
  crimsonBallDanced: (event, { who, line }) =>
    line(
      event.playerId,
      `🌹 ${event.grand ? "Grande Baile" : "Baile Carmesim"}: ${
        event.dance
          .map(({ targetId, steps }) =>
            steps === 0
              ? `${who(targetId)} fica`
              : `${who(targetId)} ${steps > 0 ? "avança" : "volta"} ${plural(Math.abs(steps), "casa", "casas")}`,
          )
          .join(", ") || "ninguém dança"
      }`,
    ),
  crimsonBallEnded: () => null,
  waltzForced: (event, { who, line }) =>
    line(event.playerId, `🌹 Valsa Forçada: ${who(event.first)} e ${who(event.second)} trocaram de lugar`),
  heartBorrowed: (event, { who, line }) =>
    line(
      event.playerId,
      `🌹 Coração Emprestado: ${who(event.playerId)} tirou ${event.energy} de energia de ${who(event.from)}`,
    ),
};
