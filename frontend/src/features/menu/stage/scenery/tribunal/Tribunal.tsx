"use client";

import { useFrame } from "@react-three/fiber";
import { useCallback, useMemo, useRef } from "react";
import { MeshStandardMaterial } from "three";
import { CHARACTERS } from "@/features/characters";
import { preferences, usePreference } from "@/features/settings/preferences";
import { useCanvasTexture } from "@/features/shared/three/canvasTexture";
import { ABOVE_FLOOR } from "../kit/geometry";
import { useDisposal } from "../kit/dispose";
import type { SceneryProps } from "../types";
import { GreatScale } from "./GreatScale";
import { WHITE_MARBLE } from "./painting";
import { RisingColumns } from "./RisingColumns";
import { SunFloor } from "./SunFloor";
import { SunShaft } from "./SunShaft";

/** Her sword strikes the floor this far into her intro. */
const { introSword, introSpeed } = CHARACTERS.themis;
const STRIKE = introSword.plantSeconds / introSpeed;
/** Without an intro to wait for (her model not in yet) the columns rise by themselves after this long. */
const PATIENCE = 2.5;

/** Themis's stage: a golden sun set in night-blue marble, a great scale always weighing, and columns her sword calls up. */
export function Tribunal({ intro, introSeconds }: SceneryProps) {
  return <Court key={intro} introSeconds={introSeconds} />;
}

function Court({ introSeconds }: Pick<SceneryProps, "introSeconds">) {
  const sparse = usePreference(preferences.effectsQuality) === "low";
  const veins = useCanvasTexture(WHITE_MARBLE);
  const materials = useMemo(
    () => ({
      // Cut at the floor while they rise through it.
      marble: new MeshStandardMaterial({ map: veins, roughness: 0.42, clippingPlanes: ABOVE_FLOOR }),
      gold: new MeshStandardMaterial({
        color: "#e0a94e",
        roughness: 0.28,
        metalness: 0.7,
        emissive: "#4a2c08",
        emissiveIntensity: 0.6,
        clippingPlanes: ABOVE_FLOOR,
      }),
    }),
    [veins],
  );
  useDisposal(materials);
  const waited = useRef(0);
  useFrame((_, delta) => void (waited.current += delta));
  const struck = useCallback(() => {
    const since = (introSeconds() ?? waited.current - PATIENCE) - STRIKE;
    return since < 0 ? null : since;
  }, [introSeconds]);

  return (
    <>
      <SunFloor struck={struck} />
      <GreatScale gold={materials.gold} struck={struck} />
      <RisingColumns marble={materials.marble} gold={materials.gold} struck={struck} />
      <SunShaft dust={sparse ? 24 : 70} />
    </>
  );
}
