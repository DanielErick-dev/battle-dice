"use client";

import { bjorn } from "@/features/characters/sheets/bjorn";
import { preferences, usePreference } from "@/features/settings/preferences";
import { Snowfall } from "../kit/Snowfall";
import { useStruck } from "../kit/struck";
import type { SceneryProps } from "../types";
import { Drifts } from "./Drifts";
import { IceFloe } from "./IceFloe";
import { IceSpears } from "./IceSpears";
import { NorthernLights } from "./NorthernLights";
import { Wolves } from "./Wolves";

/** Bjorn's stage: a floe under the northern lights that his fist breaks open. */
export function FrozenWastes({ intro, introSeconds }: SceneryProps) {
  return <Floe key={intro} introSeconds={introSeconds} />;
}

function Floe({ introSeconds }: Pick<SceneryProps, "introSeconds">) {
  const sparse = usePreference(preferences.effectsQuality) === "low";
  const struck = useStruck(introSeconds, bjorn.introFrost.impactSeconds);
  return (
    <>
      <NorthernLights struck={struck} />
      <IceFloe struck={struck} />
      <IceSpears count={sparse ? 12 : 24} struck={struck} />
      <Wolves struck={struck} />
      <Drifts />
      <Snowfall count={sparse ? 70 : 190} flash={() => 0} wind={0.8} />
      <pointLight position={[0, 1.4, -1.2]} color="#6fd0ff" intensity={2.2} distance={3.2} decay={2} />
    </>
  );
}
