import { useEffect } from "react";
import { CHARACTERS, type CharacterDefinition, type RosterEntry } from "@/features/characters";
import { preloadChairs } from "@/features/characters/accessories/chairs";
import { preloadCharacterModel } from "@/features/characters/core/CharacterModel";
import { preloadRosterProps } from "@/features/characters/core/rosterProps";

/** Starts fetching the cast's models while the arena's code is still loading; fallen forms wait for the curtain to lift. */
export function usePreloadedRoster(roster: readonly RosterEntry[]): void {
  useEffect(() => {
    const cast = roster.map(({ character }) => character);
    const own: CharacterDefinition[] = cast.map((character) => CHARACTERS[character]);
    own.forEach(({ model }) => preloadCharacterModel(model));
    preloadChairs(own.flatMap(({ chair }) => chair ?? []));
    preloadRosterProps(cast);
  }, [roster]);
}
