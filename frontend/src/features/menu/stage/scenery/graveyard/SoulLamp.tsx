"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group, PointLight, Sprite } from "three";
import { useFittedProp, useSoftDisc } from "../kit/matchAssets";
import { GLOW } from "../kit/materials";
import { flicker, wave } from "../kit/motion";
import type { Struck } from "../kit/struck";
import { LAMP } from "./layout";
import { callAt } from "./waking";

const FLAME = { slow: [0.16, 6], fast: [0.12, 19] } as const;

/** An old lamp post leaning among the graves; its flame leaps, corpse-green, while the dead are called. */
export function SoulLamp({ struck }: { struck: Struck }) {
  const { geometry, material } = useFittedProp("lanternPost");
  const disc = useSoftDisc();
  const post = useRef<Group>(null);
  const light = useRef<PointLight>(null);
  const halo = useRef<Sprite>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const flame = flicker(t, FLAME) * (0.55 + 1.1 * callAt(struck()));
    post.current?.rotation.set(LAMP.lean, LAMP.turn, LAMP.tilt + wave(t, 0.01, 0.9));
    if (light.current) light.current.intensity = flame * 1.6;
    halo.current?.scale.setScalar(0.34 * (0.6 + 0.5 * flame));
  });
  return (
    <group ref={post} position={[LAMP.x, -0.03, LAMP.z]}>
      <mesh geometry={geometry} material={material} scale={LAMP.height} />
      <group position={[0, LAMP.height * LAMP.flame, 0]}>
        <sprite ref={halo}>
          <spriteMaterial map={disc} color="#7dffcf" opacity={0.75} {...GLOW} />
        </sprite>
        <pointLight ref={light} color="#6fe8bd" distance={2.2} decay={2} />
      </group>
    </group>
  );
}
