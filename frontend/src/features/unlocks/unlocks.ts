"use client";

import type { ProgressOut } from "@/lib/api/rest";
import { useEffect } from "react";
import { session, useSession } from "@/features/account/session";
import { CHARACTERS, DEFAULT_CHARACTER_ID, type CharacterDefinition, type CharacterId } from "@/features/characters";
import { preferences, usePreference } from "@/features/settings/preferences";
import { CARD_CATALOG, type CardId } from "@/game/domain/cards/catalog";
import { HAS_SERVER } from "@/lib/api/url";

/** The player's level in the Organizador, or its owner's for everyone (the server decides); null locks nothing. */
type Level = number | null;

/** The level that opens this character, or null when they're open already. */
export function lockedUntil(id: CharacterId, level: Level): number | null {
  const { unlockLevel = 0 }: CharacterDefinition = CHARACTERS[id];
  return level !== null && unlockLevel > level ? unlockLevel : null;
}

/** The level that opens this card for the player's deck, or null when it's open already. */
export function cardLockedUntil(id: CardId, level: Level): number | null {
  const { unlockLevel = 0 } = CARD_CATALOG[id];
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

/** Whose level is being asked for: an answer about whoever was logged in before is dropped. */
let asking: string | null = null;

/** Out of reach, the last level this browser heard of stays. */
function refreshLevel(player: string): void {
  if (asking === player) return;
  asking = player;
  session.api
    .request<ProgressOut>("GET", "/progress")
    .then(({ level }) => {
      if (asking === player) preferences.level.set(level);
    })
    .catch(() => {})
    .finally(() => {
      if (asking === player) asking = null;
    });
}

/** The level, asked again when someone else logs in and on coming back to this tab (maybe from finishing a task). */
export function useLevel(): Level {
  const state = useSession();
  const player = state.kind === "in" ? `${state.user.id} ${state.user.has_organizador}` : state.kind;
  useEffect(() => {
    if (!HAS_SERVER || player === "loading") return;
    const refresh = () => {
      if (document.visibilityState === "visible") refreshLevel(player);
    };
    refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, [player]);
  return usePreference(preferences.level);
}
