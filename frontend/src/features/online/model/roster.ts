import { characterIdFor, DEFAULT_CHARACTER_ID, CHARACTERS, type RosterEntry } from "@/features/characters";
import type { Player } from "@/game/domain/types";

/** The roster of a match dealt by the server: ids carry the character, names are the players' own. */
export function rosterFromPlayers(players: readonly Pick<Player, "id" | "name" | "team">[]): RosterEntry[] {
  return players.map(({ id, name, team }) => {
    const character = characterIdFor(id) ?? DEFAULT_CHARACTER_ID;
    return { id, name, character, ability: CHARACTERS[character].ability, team };
  });
}
