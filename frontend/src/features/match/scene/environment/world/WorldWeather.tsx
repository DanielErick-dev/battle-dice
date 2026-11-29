"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect } from "react";
import { useRealmMix } from "../../realm/mix/useRealmMix";
import { worldSurface } from "../shared/lampGlow";
import { lookAt } from "./palette";
import { Rain } from "./Rain";
import { worldNow } from "./now";

/** Cloud shadows are crisp in sunlight, faint under the moon, and melt into one grey in a shower. */
const CLOUD_DAY = 0.45;
const CLOUD_NIGHT = 0.15;
/** Lamps left on by day still glow a little. */
const LAMPS_BY_DAY = 0.12;

interface WorldWeatherProps {
  /** Under a roof (the dungeon) no rain falls, nor do clouds pass. */
  outdoor: boolean;
  /** Fewer raindrops (the "low" quality). */
  low: boolean;
}

/** The mortal world's weather each frame: the shared look, the ground's wetness and cloud shadows, and the rain. */
export function WorldWeather({ outdoor, low }: WorldWeatherProps) {
  const mix = useRealmMix();
  // The ambience reads the shared look between frames: a shower mustn't outlive the match into the next one.
  useEffect(
    () => () => {
      worldNow.rain = 0;
      worldNow.wetness = 0;
    },
    [],
  );
  // Runs before the scene's other frame callbacks so they read this frame's look.
  useFrame(({ clock }) => {
    const look = lookAt(clock.elapsedTime, worldNow);
    // Heaven and hell have no weather of their own, and none falls indoors.
    const weather = outdoor ? Math.max(0, 1 - mix.current.infernal - mix.current.celestial) : 0;
    look.rain *= weather;
    look.wetness *= weather;
    worldSurface.worldTime.value = clock.elapsedTime;
    worldSurface.worldWet.value = look.wetness;
    worldSurface.worldCloud.value =
      (CLOUD_NIGHT + (CLOUD_DAY - CLOUD_NIGHT) * look.daylight) * (1 - look.rain * 0.8) * (outdoor ? 1 : 0);
    worldSurface.worldLamps.value = LAMPS_BY_DAY + (1 - LAMPS_BY_DAY) * (1 - look.daylight);
  }, -1);
  return outdoor ? <Rain low={low} /> : null;
}
