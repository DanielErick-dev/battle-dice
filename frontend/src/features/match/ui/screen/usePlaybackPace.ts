import { useEffect } from "react";
import { hasSeenAbility, markAbilitySeen, preferences, usePreference } from "@/features/settings/preferences";
import type { MatchStore } from "../../model/matchStore";

/** Hands the player's 2× and skip-seen choices to the store; returns the 2× switch for the HUD. */
export function usePlaybackPace(store: MatchStore): { doubleSpeed: boolean; toggleSpeed: () => void } {
  const doubleSpeed = usePreference(preferences.doubleSpeed);
  const skipSeen = usePreference(preferences.skipSeenAbilities);
  useEffect(() => {
    store.setPace({
      speed: doubleSpeed ? 2 : 1,
      skips: (ability) => skipSeen && hasSeenAbility(ability),
      onWatched: markAbilitySeen,
    });
  }, [store, doubleSpeed, skipSeen]);
  return { doubleSpeed, toggleSpeed: () => preferences.doubleSpeed.set(!doubleSpeed) };
}
