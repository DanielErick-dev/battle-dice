"use client";

import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import type { Hit } from "./token/impact";
import { createTimeWarp, HELD_RATE, hitStop, warpDelta } from "./timeWarp";

interface SceneClockProps {
  /** Playback speed now (2× and skips, see MatchStore.playbackRate): every clip, effect and camera move follows it. */
  rate: number;
  /** Time stopped before an ability's blow; the playback waits as long, so nothing falls behind. */
  held: boolean;
  /** The hardest hit landing this moment: a hard one stops the world for a few milliseconds. */
  hit: Hit | null;
  /** Off on the cheap rung and under reduced motion. */
  hitStops: boolean;
}

/** Warps the canvas clock, so every useFrame delta and elapsedTime runs at the playback's pace. */
export function SceneClock({ rate, held, hit, hitStops }: SceneClockProps) {
  const get = useThree((state) => state.get);
  const warp = useMemo(() => createTimeWarp(), []);
  const target = useRef(rate);

  useEffect(() => {
    target.current = held ? HELD_RATE : rate;
  }, [rate, held]);

  useEffect(() => {
    const { clock } = get();
    const original = clock.getDelta;
    // Same as three's Clock.getDelta, with the wall-clock seconds warped before they're added up.
    clock.getDelta = () => {
      if (clock.autoStart && !clock.running) {
        clock.start();
        return 0;
      }
      if (!clock.running) return 0;
      const now = performance.now();
      const real = (now - clock.oldTime) / 1000;
      clock.oldTime = now;
      const scaled = warpDelta(warp, real, target.current);
      clock.elapsedTime += scaled;
      return scaled;
    };
    return () => {
      clock.getDelta = original;
    };
  }, [get, warp]);

  const hitId = hit?.id ?? null;
  const strength = hit?.strength ?? 0;
  useEffect(() => {
    if (hitId !== null && hitStops) hitStop(warp, strength);
  }, [hitId, strength, hitStops, warp]);

  return null;
}
