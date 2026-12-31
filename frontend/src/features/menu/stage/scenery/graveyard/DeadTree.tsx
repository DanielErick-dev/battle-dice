"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { MeshStandardMaterial, type Group } from "three";
import { useCanvasTexture } from "@/features/shared/three/canvasTexture";
import { useDisposal } from "../kit/dispose";
import { ABOVE_FLOOR, taperedTube } from "../kit/geometry";
import { wave } from "../kit/motion";
import type { Struck } from "../kit/struck";
import { joined } from "../kit/turned";
import { LIMBS, MOON, TREE } from "./layout";
import { MOONFACE } from "./textures";
import { callAt } from "./waking";

/** How far it strains up and over towards him while the dead are called. */
const REACH = { stretch: 0.045, lean: 0.05 };

/** A dead tree black against the moon; it creaks in the wind, and strains upwards with his arms. */
export function DeadTree({ struck }: { struck: Struck }) {
  const moon = useCanvasTexture(MOONFACE);
  const tree = useMemo(
    () => ({
      geometry: joined(LIMBS.map(({ points, radius }) => taperedTube(points, radius, 0.95, 28, 8))),
      material: new MeshStandardMaterial({ color: "#15110e", roughness: 1, clippingPlanes: ABOVE_FLOOR }),
    }),
    [],
  );
  useDisposal(tree);
  const trunk = useRef<Group>(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const call = callAt(struck());
    trunk.current?.scale.set(1, 1 + REACH.stretch * call, 1);
    trunk.current?.rotation.set(
      0,
      0,
      wave(t, 0.008, 0.7) + wave(t, 0.004, 1.9, 1) - REACH.lean * call + wave(t, 0.006, 21) * call,
    );
  });

  return (
    <>
      <mesh position={[MOON.x, MOON.y, MOON.z]} renderOrder={-2}>
        <planeGeometry args={[(MOON.radius * 2) / 0.6, (MOON.radius * 2) / 0.6]} />
        <meshBasicMaterial map={moon} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <group ref={trunk} position={[TREE.x, 0, TREE.z]}>
        <mesh geometry={tree.geometry} material={tree.material} />
      </group>
    </>
  );
}
