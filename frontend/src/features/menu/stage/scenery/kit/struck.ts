import { useFrame } from "@react-three/fiber";
import { useCallback, useRef } from "react";
import type { SceneryProps } from "../types";

/** Reads the seconds since the scenery's great beat, null before it. */
export type Struck = () => number | null;

/** Without an intro to wait for (the model not in yet) the beat comes by itself after this long. */
const PATIENCE = 2.5;

/** The beat a scenery answers to, `beatSeconds` into the figure's intro. */
export function useStruck(introSeconds: SceneryProps["introSeconds"], beatSeconds: number): Struck {
  const waited = useRef(0);
  useFrame((_, delta) => void (waited.current += delta));
  return useCallback(() => {
    const since = (introSeconds() ?? waited.current - PATIENCE) - beatSeconds;
    return since < 0 ? null : since;
  }, [introSeconds, beatSeconds]);
}
