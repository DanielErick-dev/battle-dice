"use client";

import { useMemo } from "react";
import { CHARACTERS } from "@/features/characters";
import { preferences, usePreference } from "@/features/settings/preferences";
import { useCanvasTexture } from "@/features/shared/three/canvasTexture";
import { ABOVE_FLOOR } from "../kit/geometry";
import { useStruck } from "../kit/struck";
import { useWorn } from "../kit/worn";
import type { SceneryProps } from "../types";
import { GreatScale } from "./GreatScale";
import { WHITE_MARBLE } from "./painting";
import { RisingColumns } from "./RisingColumns";
import { SunFloor } from "./SunFloor";
import { SunShaft } from "./SunShaft";

/** Her sword strikes the floor this far into her intro. */
const { introSword, introSpeed } = CHARACTERS.themis;
const STRIKE = introSword.plantSeconds / introSpeed;

/** Marble that has stood in the rain for an age, and gold leaf worn off its edges. */
const MARBLE = {
  color: "#e6ddcf",
  roughness: 0.42,
  clippingPlanes: ABOVE_FLOOR,
  wear: { grime: "#6b6048", covered: 0.3, patch: 0.2, grain: 0.05, depth: 0.16, mirrors: 0.25 },
};
const GOLD = {
  color: "#e0a040",
  roughness: 0.22,
  metalness: 1,
  clippingPlanes: ABOVE_FLOOR,
  wear: { grime: "#3f2a10", covered: 0.32, patch: 0.1, grain: 0.03, depth: 0.1, scratched: 0.4, mirrors: 0.3 },
};

/** Themis's stage: a golden sun set in night-blue marble, a great scale always weighing, and columns her sword calls up. */
export function Tribunal({ intro, introSeconds }: SceneryProps) {
  return <Court key={intro} introSeconds={introSeconds} />;
}

function Court({ introSeconds }: Pick<SceneryProps, "introSeconds">) {
  const sparse = usePreference(preferences.effectsQuality) === "low";
  const veins = useCanvasTexture(WHITE_MARBLE);
  const looks = useMemo(
    () => ({
      // Cut at the floor while they rise through it.
      marble: { ...MARBLE, map: veins },
      gold: GOLD,
    }),
    [veins],
  );
  const materials = useWorn(looks);
  const struck = useStruck(introSeconds, STRIKE);

  return (
    <>
      <SunFloor struck={struck} />
      <GreatScale gold={materials.gold} struck={struck} />
      <RisingColumns marble={materials.marble} gold={materials.gold} struck={struck} />
      <SunShaft dust={sparse ? 24 : 70} />
    </>
  );
}
