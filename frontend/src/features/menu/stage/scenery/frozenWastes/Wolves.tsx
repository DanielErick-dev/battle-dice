"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect } from "react";
import { Color, Mesh, MeshStandardMaterial, type Object3D } from "three";
import { preloadProps, useBeastRig } from "../kit/matchAssets";
import type { Struck } from "../kit/struck";
import { howlingAt } from "./breaking";
import { WOLVES } from "./layout";

preloadProps(["beastWolf"]);

/** How tall the model is made, on its feet. */
const MODEL_HEIGHT = 4.2;
const ICE_EYES = new Color("#5cc8ff").multiplyScalar(2.6);

/** His two white wolves: they stand watch beside him, and throw their heads back to howl once he has struck. */
export function Wolves({ struck }: { struck: Struck }) {
  return WOLVES.map((wolf) => <Wolf key={wolf.x} {...wolf} struck={struck} />);
}

function Wolf({ x, z, turn, size, howls, struck }: (typeof WOLVES)[number] & { struck: Struck }) {
  const rig = useBeastRig("wolf");
  useEffect(() => whiten(rig.model), [rig]);
  useFrame((_, delta) => {
    rig.play(howlingAt(struck(), howls) ? "howl" : "idle");
    rig.eyes(ICE_EYES, delta);
    rig.update(delta);
  });
  return (
    <group position={[x, 0, z]} rotation-y={turn} scale={size / MODEL_HEIGHT}>
      <primitive object={rig.model} />
    </group>
  );
}

/** Morwen's black wolf in a winter coat: its shading kept, lifted to white. */
function whiten(wolf: Object3D) {
  wolf.traverse((node) => {
    if (!(node instanceof Mesh) || !(node.material instanceof MeshStandardMaterial) || node.material.name === "eyes")
      return;
    node.material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <color_fragment>",
        /* glsl */ `#include <color_fragment>
        float fur = dot(diffuseColor.rgb, vec3(0.3, 0.5, 0.2));
        // Slate along its back, white down its throat, belly and legs.
        float back = smoothstep(-0.15, 0.75, normalize(vNormal * mat3(viewMatrix)).y);
        vec3 coat = mix(vec3(0.74, 0.8, 0.88), vec3(0.13, 0.17, 0.24), back * 0.85);
        diffuseColor.rgb = coat * (0.45 + 0.75 * smoothstep(0.0, 0.06, fur));`,
      );
    };
    node.material.customProgramCacheKey = () => "white-wolf";
    node.material.needsUpdate = true;
  });
}
