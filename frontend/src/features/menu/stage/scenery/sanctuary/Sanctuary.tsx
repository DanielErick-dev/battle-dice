"use client";

import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import type { Material, MeshStandardMaterial } from "three";
import { preloadProps, useFittedProp } from "@/features/characters/core/props";
import { useDisposal } from "../kit/dispose";

/** The Meshy Celestial Oracle, the whole stage: its open floor (two fifths up) under his feet, its circle's middle at his. */
const ORACLE = { height: 1.7, floor: 0.48, centreZ: 0.16 };

preloadProps(["oracleSanctuary"]);

/** Seraphiel's stage in place of the rune pedestal; origin on the floor. */
export function Sanctuary() {
  const oracle = useFittedProp("oracleSanctuary");
  const { material, time } = useMemo(() => flowingWater(oracle.material), [oracle.material]);
  useDisposal(material);
  useFrame((_, delta) => advance(time, delta));
  return (
    <mesh
      geometry={oracle.geometry}
      material={material}
      position={[0, -ORACLE.height * ORACLE.floor, -ORACLE.height * ORACLE.centreZ]}
      scale={ORACLE.height}
      castShadow
      receiveShadow
    />
  );
}

function advance(time: { value: number }, delta: number): void {
  time.value += delta;
}

/** The baked texture's pale-blue water gets bright streaks sliding downward, so the fountain and its fall run. */
function flowingWater(source: Material) {
  const material = (source as MeshStandardMaterial).clone();
  const time = { value: 0 };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uFlowTime = time;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vFlowPos;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvFlowPos = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uFlowTime;\nvarying vec3 vFlowPos;")
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        // Water is where blue clearly beats red in the bake; marble and gold never do.
        float water = smoothstep(0.06, 0.18, diffuseColor.b - diffuseColor.r);
        float lane = fract(sin(floor(vFlowPos.x * 90.0 + vFlowPos.z * 60.0) * 43.7) * 917.3);
        float streak = pow(0.5 + 0.5 * sin(vFlowPos.y * 70.0 + uFlowTime * 6.0 + lane * 6.28), 6.0);
        diffuseColor.rgb += water * (streak * 0.35 + 0.05 * sin(uFlowTime * 2.0 + vFlowPos.x * 40.0));`,
      );
  };
  material.customProgramCacheKey = () => "sanctuaryFlowingWater";
  return { material, time };
}
