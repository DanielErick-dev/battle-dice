"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import type { MeshStandardMaterial } from "three";
import { CHARACTERS } from "@/features/characters";
import { preferences, usePreference } from "@/features/settings/preferences";
import type { SceneryProps } from "../types";
import { Butterflies } from "../kit/Butterflies";
import { useDisposables } from "@/features/characters/shared/disposal";
import { usePropMesh } from "../kit/matchAssets";
import { useStruck } from "../kit/struck";
import { Clods } from "./Clods";
import { Crops } from "./Crops";
import { flownInAt } from "./growing";
import { Yard } from "./Yard";

/** Meshy exports come out ±1 on their longest side; the garden's soil lies at this height in those units (measured). */
const SOIL = -0.232;
/** Wide enough for him to stand in the middle with the beds and the fence round him. */
const HALF_WIDTH = 1.3;
/** Its front faces -z in the export: turned round so the bucket, flask and sack face the camera as in Meshy's preview. */
const TURN = Math.PI;

const [FIRST_BLOW] = CHARACTERS.vinicius.introHoe.blows;

/** Garden butterflies: white, sulphur and orange, dark at the wing tips. */
const FIELD_WINGS = /* glsl */ `
  float kind = fract(vSeed * 17.0);
  color = kind < 0.4 ? vec3(0.92, 0.9, 0.82) : kind < 0.72 ? vec3(0.95, 0.72, 0.12) : vec3(0.9, 0.3, 0.05);
  float veins = pow(1.0 - abs(sin(atan(vAt.y - 0.5, vAt.x + 0.05) * 8.0)), 8.0);
  color *= 1.0 - 0.55 * veins;
  color = mix(color, vec3(0.05, 0.03, 0.02), smoothstep(0.24, 0.08, shape) * smoothstep(0.35, 0.8, vAt.x));
`;

/** Vinicius's stage: his fenced plot. Each blow of the hoe throws up earth, scares the hens and brings the crop up. */
export function FarmPlot({ intro, introSeconds }: SceneryProps) {
  const sparse = usePreference(preferences.effectsQuality) === "low";
  const struck = useStruck(introSeconds, FIRST_BLOW, intro);
  return (
    <group>
      <Garden />
      <Crops struck={struck} />
      <Clods struck={struck} />
      <Yard struck={struck} />
      <Butterflies count={sparse ? 5 : 11} struck={struck} hatchedAt={flownInAt} wings={FIELD_WINGS} size={0.062} />
    </group>
  );
}

/** The fenced beds (a Meshy model), whatever is green in them stirring in the breeze. */
function Garden() {
  const garden = usePropMesh("viniciusGarden");
  const breezy = useMemo(() => swayingGreens(garden.material as MeshStandardMaterial), [garden.material]);
  useDisposables(breezy);
  useFrame(({ clock }) => breezy.blow(clock.elapsedTime));
  return (
    <mesh
      geometry={garden.geometry}
      material={breezy.material}
      scale={HALF_WIDTH}
      position-y={-SOIL * HALF_WIDTH}
      rotation-y={TURN}
      receiveShadow
    />
  );
}

/** The model is one piece: its leaves are told from the fence by their colour, read off its own texture. */
function swayingGreens(original: MeshStandardMaterial) {
  const time = { value: 0 };
  const material = original.clone();
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = time;
    shader.uniforms.uPaint = { value: material.map };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uTime;\nuniform sampler2D uPaint;")
      .replace(
        "#include <begin_vertex>",
        /* glsl */ `
        vec3 transformed = position;
        vec3 paint = textureLod(uPaint, vMapUv, 3.0).rgb;
        float green = smoothstep(0.0, 0.06, paint.g - paint.r * 0.98) * smoothstep(${(SOIL + 0.02).toFixed(3)}, ${(SOIL + 0.5).toFixed(3)}, position.y);
        transformed.x += green * (0.05 * sin(uTime * 1.3 + position.x * 2.4 + position.z) + 0.012 * sin(uTime * 4.1 + position.z * 19.0));
        transformed.y += green * 0.012 * sin(uTime * 3.3 + position.x * 17.0);`,
      );
  };
  return { material, blow: (seconds: number) => void (time.value = seconds), dispose: () => material.dispose() };
}
