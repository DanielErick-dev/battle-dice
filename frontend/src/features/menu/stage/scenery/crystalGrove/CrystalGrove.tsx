"use client";

import { preferences, usePreference } from "@/features/settings/preferences";
import { useCanvasTexture } from "@/features/shared/three/canvasTexture";
import { useInlay } from "../kit/inlay";
import { MirrorDais } from "../kit/MirrorDais";
import { useStruck } from "../kit/struck";
import type { SceneryProps } from "../types";
import { flashAt, RING_SECONDS, WAND_AT } from "./blooming";
import { Butterflies } from "./Butterflies";
import { GreatSnowflake } from "./GreatSnowflake";
import { IceLotuses } from "./IceLotuses";
import { DAIS } from "./layout";
import { Snowfall } from "../kit/Snowfall";
import { FROST_FERNS, LAKE_ICE } from "./textures";

/** Frost running out over the lake from her feet as her wand goes round, then glinting where it lies. */
const FROST = /* glsl */ `
  float grown = uStruck > 50.0 ? 0.0 : uStruck / ${RING_SECONDS.toFixed(2)} * 1.1;
  float there = smoothstep(0.0, 0.12, grown - reach);
  float front = exp(-pow((grown - reach) * 14.0, 2.0)) * step(uStruck, 50.0);
  float glint = pow(noise(vec2(turn * 26.0, reach * 34.0)), 5.0) * (0.5 + 0.5 * sin(uTime * 1.8 + turn * 31.0 + reach * 60.0));
  return mix(vec3(0.02, 0.07, 0.11), vec3(0.36, 0.72, 0.86) * (0.8 + 2.2 * glint), there) + vec3(0.6, 0.95, 1.0) * front * 1.4;
`;

/** The Crystal Fairy's stage: a frozen lake that comes into flower as her wand goes round. */
export function CrystalGrove({ intro, introSeconds }: SceneryProps) {
  return <FrozenLake key={intro} introSeconds={introSeconds} />;
}

function FrozenLake({ introSeconds }: Pick<SceneryProps, "introSeconds">) {
  const sparse = usePreference(preferences.effectsQuality) === "low";
  const struck = useStruck(introSeconds, WAND_AT);
  const ice = useCanvasTexture(LAKE_ICE);
  const mask = useCanvasTexture(FROST_FERNS);
  return (
    <>
      <MirrorDais dais={DAIS} marble={ice} inlay={useInlay(mask, FROST, struck)} shine={16} trim="#9fd6ea" />
      <GreatSnowflake struck={struck} />
      <IceLotuses count={sparse ? 10 : 17} struck={struck} />
      <Butterflies count={sparse ? 4 : 9} lotuses={sparse ? 10 : 17} struck={struck} />
      <Snowfall count={sparse ? 60 : 150} flash={() => flashAt(struck())} />
      <pointLight position={[0, 1.5, -0.6]} color="#7fe3ff" intensity={2} distance={3.2} decay={2} />
    </>
  );
}
