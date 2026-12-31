"use client";

import type { MeshStandardMaterial } from "three";
import { preferences, usePreference } from "@/features/settings/preferences";
import { useCanvasTexture } from "@/features/shared/three/canvasTexture";
import { useInlay } from "../kit/inlay";
import { Dragon } from "../kit/Dragon";
import { MirrorDais } from "../kit/MirrorDais";
import { useStruck } from "../kit/struck";
import type { SceneryProps } from "../types";
import { Bubbles } from "./Bubbles";
import { Fish } from "./Fish";
import { DAIS } from "./layout";
import { leviathanAt, PART_AT } from "./parting";
import { PartedSea } from "./PartedSea";
import { Reef } from "./Reef";
import { SEA_MARBLE, TIDE_INLAY } from "./textures";
import { Trident } from "./Trident";

/** Gold under moving water: caustics wander over it, and a tide of light runs out as the sea parts. */
const UNDER_WATER = /* glsl */ `
  vec2 at = vec2(cos(turn), sin(turn)) * reach * 5.0;
  float web = noise(at + vec2(uTime * 0.35, uTime * 0.2)) - noise(at * 1.1 + vec2(9.0 - uTime * 0.3, uTime * 0.25));
  float caustic = pow(1.0 - min(1.0, abs(web) * 2.0), 4.0);
  return vec3(0.7, 0.45, 0.13) * (0.75 + 0.5 * caustic) + vec3(0.55, 0.95, 0.85) * caustic * 0.35 + vec3(1.0, 0.82, 0.4) * ring(reach) * 2.2;
`;

/** Auric's stage: gold set in sea-blue marble, and the sea itself standing behind him until he parts it. */
export function SunkenTemple({ intro, introSeconds }: SceneryProps) {
  return <Depths key={intro} introSeconds={introSeconds} />;
}

function Depths({ introSeconds }: Pick<SceneryProps, "introSeconds">) {
  const sparse = usePreference(preferences.effectsQuality) === "low";
  const struck = useStruck(introSeconds, PART_AT);
  const marble = useCanvasTexture(SEA_MARBLE);
  const mask = useCanvasTexture(TIDE_INLAY);
  return (
    <>
      <MirrorDais dais={DAIS} marble={marble} inlay={useInlay(mask, UNDER_WATER, struck)} shine={20} />
      <Trident />
      <PartedSea struck={struck} />
      <Fish count={sparse ? 9 : 21} struck={struck} />
      <Bubbles />
      <Reef />
      <Dragon length={1.9} curl={0.055} way={leviathanAt} skin={wet} />
      <pointLight position={[0, 1.5, -1]} color="#ffcf73" intensity={2.4} distance={3.5} decay={2} />
    </>
  );
}

/** The Leviathan's own scales, wet, with a little of the sea's light in them. */
function wet(scales: MeshStandardMaterial): MeshStandardMaterial {
  const skin = scales.clone();
  skin.setValues({
    roughness: 0.22,
    metalness: 0.35,
    emissive: "#8fe8ff",
    emissiveMap: scales.map,
    emissiveIntensity: 0.5,
  });
  return skin;
}
