"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { useRealmMix } from "../../realm/mix/useRealmMix";
import { worldSurface } from "../shared/lampGlow";
import { flickerAt } from "./lampFlicker";
import { lookAt } from "./palette";
import { Rain } from "./Rain";
import { worldNow } from "./now";
import { wetWeather } from "@/features/shared/three/wetness";
import { atmosphere, hazeFor, mistFor, seaMistFor } from "../../atmosphere/atmosphereState";
import { hourAt } from "./clock";

/** Cloud shadows are crisp in sunlight, faint under the moon, and melt into one grey in a shower. */
const CLOUD_DAY = 0.4;
const CLOUD_NIGHT = 0.1;
/** Lamps left on by day still glow a little. */
const LAMPS_BY_DAY = 0.12;

interface WorldWeatherProps {
  /** Under a roof (the dungeon) no rain falls, nor do clouds pass. */
  outdoor: boolean;
  /** Fewer raindrops (the "low" quality). */
  low: boolean;
  /** A fresh key for each dark ability shown (see lampFlicker): the lamps stutter as it starts. */
  darkCue: number | null;
}

/** The mortal world's weather each frame: the shared look, the ground's wetness and cloud shadows, and the rain. */
export function WorldWeather({ outdoor, low, darkCue }: WorldWeatherProps) {
  const mix = useRealmMix();
  const flicker = useRef({ cue: null as number | null, from: -Infinity });
  // The ambience reads the shared look between frames: a shower mustn't outlive the match into the next one.
  useEffect(
    () => () => {
      worldNow.rain = 0;
      worldNow.wetness = 0;
      wetWeather.wetness.value = 0;
      Object.assign(atmosphere, { cloud: 0, mist: 0, seaMist: 0, haze: 0, sunGlow: 0 });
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
    worldSurface.worldRain.value = look.rain;
    wetWeather.wetness.value = look.wetness;
    wetWeather.time.value = clock.elapsedTime;
    atmosphere.time = clock.elapsedTime;
    atmosphere.overcast = look.rain;
    atmosphere.cloud = (CLOUD_NIGHT + (CLOUD_DAY - CLOUD_NIGHT) * look.daylight) * (1 - look.rain * 0.8) * weather;
    atmosphere.mist = mistFor(look.daylight, look.twilight, look.wetness) * weather;
    atmosphere.seaMist = seaMistFor(hourAt(clock.elapsedTime), look.daylight, look.twilight) * weather;
    atmosphere.haze = hazeFor(look.daylight, look.rain) * weather;
    atmosphere.sunColor.copy(look.keyColor);
    atmosphere.sunGlow = (0.15 + look.daylight * 0.85) * (1 - look.rain * 0.7) * weather;
    if (darkCue !== null && darkCue !== flicker.current.cue) flicker.current.from = clock.elapsedTime;
    flicker.current.cue = darkCue;
    worldSurface.worldLamps.value =
      (LAMPS_BY_DAY + (1 - LAMPS_BY_DAY) * (1 - look.daylight)) * flickerAt(clock.elapsedTime - flicker.current.from);
  }, -1);
  return outdoor ? <Rain low={low} /> : null;
}
