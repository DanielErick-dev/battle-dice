import { useCallback, useEffect, useMemo, useState } from "react";
import { characterIdFor } from "@/features/characters";
import type { Player } from "@/game/domain/types";
import { preloadRareProps } from "@/features/characters/core/rosterProps";
import { loadingTips } from "../hud/loadingTips";

function castOf(castKey: string) {
  return castKey
    .split(",")
    .map(characterIdFor)
    .filter((id) => id !== null);
}

/** The loading curtain: lifted once the scene is ready, showing tips about this cast meanwhile. */
export function useSceneCurtain(
  players: readonly Player[],
  setLive: (live: boolean) => void,
  onSceneReady: (() => void) | undefined,
) {
  /** The scene has loaded and compiled everything: the curtain lifts. */
  const [ready, setReady] = useState(false);
  const castKey = players.map((player) => player.id).join(",");
  const onReady = useCallback(() => {
    setReady(true);
    onSceneReady?.();
    // Second loading stage: what only an ability shows comes down while the first turn plays.
    preloadRareProps(castOf(castKey));
  }, [onSceneReady, castKey]);
  useEffect(() => {
    setLive(ready);
    return () => setLive(false);
  }, [setLive, ready]);
  const tips = useMemo(() => loadingTips(castOf(castKey), castKey.length), [castKey]);
  return { ready, onReady, tips };
}
