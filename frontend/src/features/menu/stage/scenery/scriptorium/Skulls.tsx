"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { MeshBasicMaterial, SphereGeometry } from "three";
import { useDisposables } from "@/features/characters/shared/disposal";
import { preloadProps, Prop, usePropMesh } from "../kit/matchAssets";
import { HOT_GLOW } from "../kit/materials";
import type { Struck } from "../kit/struck";
import { SKULLS } from "./layout";
import { burningAt } from "./signing";

preloadProps(["skull"]);

/** Old signatories' skulls among the candles; a light comes on in their sockets as the contracts burn. */
export function Skulls({ struck }: { struck: Struck }) {
  const { geometry, material } = usePropMesh("skull");
  const pieces = useMemo(
    () => ({
      bone: Object.assign(material.clone(), { color: material.color.clone().multiplyScalar(0.75) }),
      ember: new SphereGeometry(1, 10, 8),
      eyes: new MeshBasicMaterial({ color: "#ff2b3c", ...HOT_GLOW }),
    }),
    [material],
  );
  useDisposables(pieces);
  useFrame(({ clock }) => {
    pieces.eyes.setValues({ opacity: burningAt(struck()) * (0.8 + 0.2 * Math.sin(clock.elapsedTime * 11)) });
  });
  return SKULLS.map(({ x, z, height, turn, tilt }) => (
    <group key={x} position={[x, height / 2 - 0.008, z]} rotation={[0, turn, tilt]}>
      <Prop geometry={geometry} material={pieces.bone} height={height} />
      {[-0.155, 0.155].map((side) => (
        <mesh
          key={side}
          geometry={pieces.ember}
          material={pieces.eyes}
          position={[side * height, 0.02 * height, 0.29 * height]}
          scale={height * 0.065}
        />
      ))}
    </group>
  ));
}
