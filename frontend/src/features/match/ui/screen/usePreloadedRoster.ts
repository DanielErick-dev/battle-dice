import { useEffect } from "react";
import type { RosterEntry } from "@/features/characters";
import { preloadChairs } from "@/features/characters/accessories/chairs";
import { preloadCharacterModel } from "@/features/characters/core/CharacterModel";
import { preloadRosterProps } from "@/features/characters/core/rosterProps";
import { chairsOf, modelsOf } from "./characterAssets";

/** Starts fetching the cast's models while the arena's code is still loading. */
export function usePreloadedRoster(roster: readonly RosterEntry[]): void {
  useEffect(() => {
    roster.flatMap(({ character }) => modelsOf(character)).forEach(preloadCharacterModel);
    preloadChairs(roster.flatMap(({ character }) => chairsOf(character)));
    preloadRosterProps(roster.map(({ character }) => character));
  }, [roster]);
}
