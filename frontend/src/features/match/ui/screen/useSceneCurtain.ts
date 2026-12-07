import { useCallback, useEffect, useMemo, useState } from "react";
import { characterIdFor } from "@/features/characters";
import type { Player } from "@/game/domain/types";
import { loadingTips } from "../hud/loadingTips";

/** The loading curtain: lifted once the scene is ready, showing tips about this cast meanwhile. */
export function useSceneCurtain(
  players: readonly Player[],
  setLive: (live: boolean) => void,
  onSceneReady: (() => void) | undefined,
) {
  /** The scene has loaded and compiled everything: the curtain lifts. */
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => {
    setReady(true);
    onSceneReady?.();
  }, [onSceneReady]);
  useEffect(() => {
    setLive(ready);
    return () => setLive(false);
  }, [setLive, ready]);
  const castKey = players.map((player) => player.id).join(",");
  const tips = useMemo(
    () =>
      loadingTips(
        castKey
          .split(",")
          .map(characterIdFor)
          .filter((id) => id !== null),
        castKey.length,
      ),
    [castKey],
  );
  return { ready, onReady, tips };
}
