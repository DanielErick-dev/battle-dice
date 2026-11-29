import { HIDDEN, type Hidden } from "@/game/domain/core/hidden";
import type { Clause } from "@/game/domain/characters/scribe/types";
import { CLAUSE_TEXT } from "../clauseText";
import { plural, type LogLines } from "./lines";

/** The Flesh Scribe: seals, ink, prophecies and the Poisoned Contract. */
export const scribeLines: LogLines<
  | "sealsWritten"
  | "sealBroken"
  | "inkGained"
  | "prophecyWritten"
  | "prophecyJudged"
  | "contractSigned"
  | "cardsPoisoned"
  | "scrollBroken"
  | "poisonBacklash"
  | "handSpasm"
> = {
  sealsWritten: (event, { who, line }) =>
    line(
      event.playerId,
      `${who(event.playerId)} escreveu ${plural(event.tiles.length, "selo", "selos")} de sangue e cinza`,
    ),
  sealBroken: (event, { who, line }) =>
    line(
      event.playerId,
      event.kind === "flesh"
        ? `${who(event.playerId)} pisou no Selo de Carne de ${who(event.owner)}`
        : `${who(event.playerId)} pisou no Selo de Cinza de ${who(event.owner)}: era blefe`,
    ),
  inkGained: () => null,
  prophecyWritten: (event, { who, line }) =>
    line(event.playerId, `${who(event.playerId)} escreveu uma Profecia Sanguínea sobre ${who(event.targetId)}`),
  prophecyJudged: (event, { who, line }) =>
    line(
      event.playerId,
      (event.hits === 0
        ? `A profecia sobre ${who(event.playerId)} se dissipou`
        : `${who(event.playerId)} cumpriu ${plural(event.hits, "cláusula", "cláusulas")} da profecia e pagou a ${who(event.owner)}`) +
        clauseVerdicts(event.clauses, event.met),
    ),
  contractSigned: (event, { who, line }) =>
    line(event.playerId, `${who(event.playerId)} enfiou um Contrato Envenenado na mão de ${who(event.targetId)}`),
  cardsPoisoned: (event, { who, line }) =>
    line(
      event.playerId,
      event.count === 1
        ? `Uma carta de ${who(event.playerId)} foi envenenada`
        : `${event.count} cartas de ${who(event.playerId)} foram envenenadas`,
    ),
  scrollBroken: (event, { who, line }) =>
    line(
      event.playerId,
      event.genuine
        ? `${who(event.playerId)} rasgou o pergaminho verdadeiro: o contrato acabou`
        : `${who(event.playerId)} rasgou o pergaminho falso: o veneno se espalhou`,
    ),
  poisonBacklash: (event, { who, line }) =>
    line(event.playerId, `A carta envenenada se voltou contra ${who(event.playerId)}`),
  handSpasm: (event, { who, line }) =>
    line(event.playerId, `${who(event.playerId)} fez a mão de ${who(event.targetId)} jogar uma carta à força`),
};

/** For the writer only (others get HIDDEN clauses): which of them came true. */
function clauseVerdicts(clauses: readonly (Clause | Hidden)[], met: readonly (Clause | Hidden)[]): string {
  const known = clauses.filter((clause): clause is Clause => clause !== HIDDEN);
  if (known.length === 0) return "";
  return ` (${known.map((clause) => `${CLAUSE_TEXT[clause].name} ${met.includes(clause) ? "✓" : "✗"}`).join(", ")})`;
}
