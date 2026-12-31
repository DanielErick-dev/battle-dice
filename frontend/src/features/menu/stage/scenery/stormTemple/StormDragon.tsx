"use client";

import type { MeshStandardMaterial } from "three";
import { Dragon } from "../kit/Dragon";
import type { Struck } from "../kit/struck";
import { dragonAt } from "./storm";

/** How brightly its scales burn: at rest, and as the bolt runs through it. */
const GLOW = { rest: 0.35, struck: 3 };

/** The storm's own dragon, winding in and out of the gate; the bolt sets it alight and hurls it round. */
export function StormDragon({ struck }: { struck: Struck }) {
  return (
    <Dragon
      length={1.7}
      curl={0.06}
      way={(t, ahead) => dragonAt(t, struck(), ahead)}
      skin={gilded}
      onSkin={(scales) => {
        const since = struck();
        const lit = since === null ? 0 : Math.exp(-since * 0.8);
        scales.setValues({ emissiveIntensity: GLOW.rest + (GLOW.struck - GLOW.rest) * lit });
      }}
    />
  );
}

/** Its sea-green scales turned to gold, their light and shade kept. */
function gilded(green: MeshStandardMaterial): MeshStandardMaterial {
  const gilt = green.clone();
  gilt.setValues({ emissive: "#ffffff", roughness: 0.32, metalness: 0.55 });
  gilt.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <map_fragment>",
        /* glsl */ `#include <map_fragment>
        float shade = smoothstep(0.02, 0.5, dot(diffuseColor.rgb, vec3(0.3, 0.5, 0.2)));
        diffuseColor.rgb = mix(vec3(0.16, 0.05, 0.01), vec3(1.0, 0.68, 0.2), shade);`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        "totalEmissiveRadiance *= mix(vec3(0.02, 0.004, 0.0), vec3(1.0, 0.55, 0.1), shade * shade);",
      );
  };
  gilt.customProgramCacheKey = () => "storm-dragon";
  return gilt;
}
