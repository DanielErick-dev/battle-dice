import { useFrame } from "@react-three/fiber";
import { useCallback, useLayoutEffect, useRef } from "react";
import type { SceneryProps } from "../types";

/** Reads the seconds since the scenery's great beat, null before it. */
export type Struck = () => number | null;

/** Without an intro to wait for (the model not in yet) the beat comes by itself after this long. */
const PATIENCE = 2.5;

/**
 * The beat a scenery answers to, `beatSeconds` into the figure's intro; `intro` winds it back for a replay.
 * Don't key a scenery on `intro` instead: building it all again freezes the page for seconds.
 */
export function useStruck(
  introSeconds: SceneryProps["introSeconds"],
  beatSeconds: number,
  intro: SceneryProps["intro"],
): Struck {
  const waited = useRef(0);
  useLayoutEffect(() => void (waited.current = 0), [intro]);
  useFrame((_, delta) => void (waited.current += delta));
  return useCallback(() => {
    const since = (introSeconds() ?? waited.current - PATIENCE) - beatSeconds;
    return since < 0 ? null : since;
  }, [introSeconds, beatSeconds]);
}
