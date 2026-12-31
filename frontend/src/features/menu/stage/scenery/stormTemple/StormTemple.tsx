"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { PointLight } from "three";
import { CHARACTERS } from "@/features/characters";
import { preferences, usePreference } from "@/features/settings/preferences";
import { useCanvasTexture } from "@/features/shared/three/canvasTexture";
import { useInlay } from "../kit/inlay";
import { MirrorDais } from "../kit/MirrorDais";
import { useStruck, type Struck } from "../kit/struck";
import type { SceneryProps } from "../types";
import { Gate } from "./Gate";
import { DAIS } from "./layout";
import { SLATE, STORM_INLAY } from "./painting";
import { StormClouds } from "./StormClouds";
import { StormDragon } from "./StormDragon";

/** The bolt comes down on him this far into his intro. */
const { introStrikeSeconds, introSpeed } = CHARACTERS.monk;
const STRIKE = introStrikeSeconds / introSpeed;

/** Dull gold until the bolt fills it; from then on currents crawl through it, and it breathes. */
const CHARGED = /* glsl */ `
  float full = uStruck > 98.0 ? 0.0 : 1.0;
  float crawl = noise(vec2(turn * 3.0 + reach * 6.0, reach * 9.0 - uTime * 1.3));
  float vein = pow(1.0 - abs(crawl * 2.0 - 1.0), 9.0);
  float after = full * exp(-uStruck * 0.5);
  float breath = 0.5 + 0.5 * sin(uTime * 1.1);
  return vec3(0.6, 0.4, 0.13) * (0.8 + 0.25 * breath)
    + vec3(1.0, 0.82, 0.32) * (vein * (0.25 + 0.6 * full) + after * 0.8 + ring(reach) * full * 2.6);
`;

/** The Elder Monk's stage: slate inlaid with gold, a gate and its gong, and a storm he brings down and then stills. */
export function StormTemple({ intro, introSeconds }: SceneryProps) {
  return <Storm key={intro} introSeconds={introSeconds} />;
}

function Storm({ introSeconds }: Pick<SceneryProps, "introSeconds">) {
  const sparse = usePreference(preferences.effectsQuality) === "low";
  const struck = useStruck(introSeconds, STRIKE);
  const slate = useCanvasTexture(SLATE);
  const mask = useCanvasTexture(STORM_INLAY);
  return (
    <>
      <MirrorDais dais={DAIS} marble={slate} inlay={useInlay(mask, CHARGED, struck)} shine={26} />
      <Gate struck={struck} />
      <StormClouds count={sparse ? 12 : 26} struck={struck} />
      <StormDragon struck={struck} />
      <Thunder struck={struck} />
    </>
  );
}

/** The bolt's flash over the gate and the floor, dying to a warm glow. */
function Thunder({ struck }: { struck: Struck }) {
  const light = useRef<PointLight>(null);
  useFrame(() => {
    const since = struck();
    if (light.current)
      light.current.intensity = 1.2 + (since === null ? 0 : 16 * Math.exp(-since * 3) + 1.5 * Math.exp(-since * 0.4));
  });
  return <pointLight ref={light} position={[0, 1.7, -0.25]} color="#ffdf8a" distance={4} decay={2} />;
}
