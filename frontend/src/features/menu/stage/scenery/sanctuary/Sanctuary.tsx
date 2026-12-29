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
  return <Oracle liquid={WATER} />;
}

/** The same stage after the Fall: the marble charred, lava where the water ran. */
export function ScorchedSanctuary() {
  return <Oracle liquid={LAVA} />;
}

function Oracle({ liquid }: { liquid: Liquid }) {
  const oracle = useFittedProp("oracleSanctuary");
  const { material, time } = useMemo(() => flowing(oracle.material, liquid), [oracle.material, liquid]);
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

interface Liquid {
  id: string;
  /** GLSL run over the baked colour; `water` (0 to 1), `streak`, `vFlowPos` and `uFlowTime` are at hand. */
  paint: string;
  /** GLSL added to the light it gives off. */
  glow: string;
}

const WATER: Liquid = {
  id: "water",
  paint: "diffuseColor.rgb += water * (streak * 0.35 + 0.05 * sin(uFlowTime * 2.0 + vFlowPos.x * 40.0));",
  glow: "",
};

const LAVA: Liquid = {
  id: "lava",
  paint: `float ash = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
        diffuseColor.rgb = mix(vec3(0.02, 0.012, 0.012) + ash * ash * vec3(0.17, 0.115, 0.105), vec3(0.05, 0.008, 0.0), water);`,
  glow: `float crust = 0.5 + 0.25 * sin(vFlowPos.y * 34.0 + uFlowTime * 1.3 + 2.0 * sin(vFlowPos.x * 45.0))
          + 0.25 * sin(vFlowPos.x * 60.0 + vFlowPos.z * 38.0 + 1.6 * sin(vFlowPos.y * 21.0 + uFlowTime * 0.9));
        totalEmissiveRadiance += water * mix(vec3(0.35, 0.02, 0.0), vec3(1.9, 0.5, 0.06), crust * crust);`,
};

/** The baked texture's pale-blue water gets bright streaks sliding downward, so the fountain and its fall run. */
function flowing(source: Material, liquid: Liquid) {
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
        ${liquid.paint}`,
      )
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\n${liquid.glow}`);
  };
  material.customProgramCacheKey = () => `sanctuaryFlowing:${liquid.id}`;
  return { material, time };
}
