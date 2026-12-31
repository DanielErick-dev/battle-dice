import { useCallback, useEffect, useMemo, useState } from "react";
import { characterIdFor } from "@/features/characters";
import type { AbilityId, Player } from "@/game/domain/types";
import { preloadChairs } from "@/features/characters/accessories/chairs";
import { preloadCharacterModel } from "@/features/characters/core/CharacterModel";
import { preloadRareProps } from "@/features/characters/core/rosterProps";
import type { GameAudio } from "../../hooks/useGameAudio";
import { loadingTips } from "../hud/loadingTips";
import { chairsOf, modelsOf } from "./characterAssets";

function castOf(castKey: string) {
  return castKey
    .split(",")
    .map(characterIdFor)
    .filter((id) => id !== null);
}

/** The loading curtain: lifted once the scene is ready, showing tips about this cast meanwhile. */
export function useSceneCurtain(
  players: readonly Player[],
  audio: Pick<GameAudio, "setLive" | "sounds">,
  onSceneReady: (() => void) | undefined,
) {
  /** The scene has loaded and compiled everything: the curtain lifts. */
  const [ready, setReady] = useState(false);
  const castKey = players.map((player) => player.id).join(",");
  const abilitiesKey = players.map((player) => player.ability ?? "").join(",");
  const { setLive, sounds } = audio;
  const onReady = useCallback(() => {
    setReady(true);
    onSceneReady?.();
    // Second loading stage: what only an ability shows comes down while the first turn plays.
    const cast = castOf(castKey);
    preloadRareProps(cast);
    // Already here but for a fallen form's.
    cast.flatMap(modelsOf).forEach(preloadCharacterModel);
    preloadChairs(cast.flatMap(chairsOf));
    sounds.preloadVoices(abilitiesKey.split(",").filter((ability): ability is AbilityId => ability !== ""));
  }, [onSceneReady, castKey, abilitiesKey, sounds]);
  useEffect(() => {
    setLive(ready);
    return () => setLive(false);
  }, [setLive, ready]);
  const tips = useMemo(() => loadingTips(castOf(castKey), castKey.length), [castKey]);
  return { ready, onReady, tips };
}
