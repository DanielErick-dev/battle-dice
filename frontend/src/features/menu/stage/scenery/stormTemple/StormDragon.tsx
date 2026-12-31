"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { MeshStandardMaterial, type Group, type Mesh } from "three";
import { useDisposal } from "../kit/dispose";
import { LEVIATHAN_HEAD_TURN, swim, useLeviathans } from "../kit/matchAssets";
import type { Struck } from "../kit/struck";
import { dragonAt } from "./storm";

const LENGTH = 1.7;
/** How far every joint bends to lie along the round it flies. */
const CURL = 0.06;
/** How brightly its scales burn: at rest, and as the bolt runs through it. */
const GLOW = { rest: 0.35, struck: 3 };

/** The storm's own dragon, winding in and out of the gate; the bolt sets it alight and hurls it round. */
export function StormDragon({ struck }: { struck: Struck }) {
  const [rig] = useLeviathans(1, LENGTH, false);
  const body = useRef<Group>(null);
  const scales = useMemo(() => {
    let found: MeshStandardMaterial | undefined;
    rig?.object.traverse((node) => {
      if ((node as Mesh).isMesh) found ??= (node as Mesh).material as MeshStandardMaterial;
    });
    return gilded(found ?? new MeshStandardMaterial());
  }, [rig]);
  useDisposal(scales);
  useEffect(() => {
    rig?.object.traverse((node) => {
      if ((node as Mesh).isMesh) (node as Mesh).material = scales;
    });
  }, [rig, scales]);

  useFrame(({ clock }) => {
    if (!body.current || !rig) return;
    const t = clock.elapsedTime;
    const since = struck();
    const [x, y, z] = dragonAt(t, since);
    const [aheadX, aheadY, aheadZ] = dragonAt(t, since, 0.05);
    const [dx, dy, dz] = [aheadX - x, aheadY - y, aheadZ - z];
    body.current.position.set(x, y, z);
    // Its head leads along +x.
    body.current.rotation.set(0, Math.atan2(-dz, dx), Math.atan2(dy, Math.hypot(dx, dz)), "YZX");
    swim(rig, t, 1, CURL);
    const lit = since === null ? 0 : Math.exp(-since * 0.8);
    scales.setValues({ emissiveIntensity: GLOW.rest + (GLOW.struck - GLOW.rest) * lit });
  });

  return <group ref={body}>{rig && <primitive object={rig.object} rotation-y={LEVIATHAN_HEAD_TURN} />}</group>;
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
