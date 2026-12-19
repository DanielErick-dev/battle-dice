"use client";

import { useEffect } from "react";
import { session } from "@/features/account/session";
import { CHARACTERS, DEFAULT_CHARACTER_ID, type CharacterDefinition, type CharacterId } from "@/features/characters";
import { preferences, usePreference } from "@/features/settings/preferences";
import { HAS_SERVER } from "@/lib/api/url";

/** The owner's level in the Organizador, the same for every player; null when nothing is locked. */
type Level = number | null;

/** The level that opens this character, or null when they're open already. */
export function lockedUntil(id: CharacterId, level: Level): number | null {
  const { unlockLevel = 0 }: CharacterDefinition = CHARACTERS[id];
  return level !== null && unlockLevel > level ? unlockLevel : null;
}

/** The same seats, with the default character in place of the locked ones. */
export function openSeats(
  seats: readonly [CharacterId, ...CharacterId[]],
  level: Level,
): [CharacterId, ...CharacterId[]] {
  const open = (id: CharacterId) => (lockedUntil(id, level) === null ? id : DEFAULT_CHARACTER_ID);
  const [first, ...rest] = seats;
  return [open(first), ...rest.map(open)];
}

let asking: Promise<void> | null = null;

/** Out of reach, the last level this browser heard of stays. */
function refreshLevel(): void {
  asking ??= session.api
    .request<{ level: Level }>("GET", "/progress")
    .then(({ level }) => preferences.level.set(level))
    .catch(() => {})
    .finally(() => {
      asking = null;
    });
}

/** The level, asked again whenever the player comes back to this tab (maybe from finishing a task). */
export function useLevel(): Level {
  useEffect(() => {
    if (!HAS_SERVER) return;
    const refresh = () => {
      if (document.visibilityState === "visible") refreshLevel();
    };
    refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, []);
  return usePreference(preferences.level);
}
