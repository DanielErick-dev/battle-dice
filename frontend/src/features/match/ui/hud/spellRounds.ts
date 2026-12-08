import { BROWNOUT_TURNS, isBlackedOut } from "@/game/domain/characters/alva/systems";
import type { Inversion } from "@/game/domain/characters/alchemist/types";
import type { Player } from "@/game/domain/types";

/** Rounds of Unidade Alva's Blackout still to go: the longest any victim has left (0 when nobody is out). */
export function blackoutRoundsLeft(players: readonly Player[]): number {
  return Math.max(0, ...players.filter(isBlackedOut).map((player) => player.emp - BROWNOUT_TURNS));
}

/** Rounds of the Alchemist's Inversion still to go: on her own turn the current one is already spent. */
export function inversionRoundsLeft(inversion: Inversion | null, activePlayerId: string): number {
  if (!inversion) return 0;
  return Math.max(1, inversion.turnsLeft - (activePlayerId === inversion.owner ? 1 : 0));
}
