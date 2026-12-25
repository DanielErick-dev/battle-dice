import { sideOf } from "@/game/domain/core/teams";
import type { Player } from "@/game/domain/types";

export interface TeamLook {
  name: string;
  color: string;
}

/** Away from the reds and golds that mean danger and victory on the board. */
const TEAMS: readonly TeamLook[] = [
  { name: "Time Azul", color: "#60a5fa" },
  { name: "Time Laranja", color: "#fb923c" },
  { name: "Time Verde", color: "#4ade80" },
  { name: "Time Rosa", color: "#f472b6" },
];

/** A team's name and colour; null for someone playing alone. */
export function teamLook(team: number | null | undefined): TeamLook | null {
  return typeof team === "number" ? (TEAMS[team % TEAMS.length] ?? null) : null;
}

const names = new Intl.ListFormat("pt-BR", { type: "conjunction" });

/** "Bjorn", or "Bjorn e Fada" when the winner's team wins with them. */
export function winnerNames(players: readonly Pick<Player, "id" | "name" | "team">[], winnerId: string): string {
  return names.format(sideOf(players, winnerId).map(({ name }) => name));
}

/** "Bjorn venceu!", "Bjorn e Fada venceram!" */
export function victoryLine(players: readonly Pick<Player, "id" | "name" | "team">[], winnerId: string): string {
  const many = sideOf(players, winnerId).length > 1;
  return `${winnerNames(players, winnerId)} ${many ? "venceram" : "venceu"}!`;
}
