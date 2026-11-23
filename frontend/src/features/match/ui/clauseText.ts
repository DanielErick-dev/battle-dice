import { APPROACH_REACH } from "@/game/domain/characters/scribe/prophecy";
import type { Clause } from "@/game/domain/characters/scribe/types";

/** The Blood Prophecy's clauses, as the Scribe picks them. */
export const CLAUSE_TEXT: Readonly<Record<Clause, { name: string; rule: string }>> = {
  hasty: { name: "Passo Apressado", rule: "Tirar 4 ou mais no dado" },
  hesitant: { name: "Passo Hesitante", rule: "Tirar 3 ou menos no dado" },
  restless: { name: "Mão Inquieta", rule: "Jogar 1 ou mais cartas no turno" },
  restrained: { name: "Mão Contida", rule: "Terminar o turno sem jogar carta" },
  awakening: { name: "Despertar de Poder", rule: "Usar a habilidade ativa" },
  caution: { name: "Cautela Extrema", rule: "Terminar com a habilidade carregada sem usar" },
  ambition: { name: "Ambição", rule: "Ganhar energia ou comprar/roubar cartas" },
  misstep: { name: "Passo em Falso", rule: "Passar ou parar numa casa com efeito ou armadilha" },
  cleanGround: { name: "Terreno Limpo", rule: "Terminar o turno numa casa comum" },
  approach: { name: "Aproximação", rule: `Passar ou parar a até ${APPROACH_REACH} casas de outro jogador` },
};
