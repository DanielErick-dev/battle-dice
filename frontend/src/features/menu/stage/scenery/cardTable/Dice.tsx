"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { MeshStandardMaterial, type Group } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { useCanvasTextures } from "@/features/shared/three/canvasTexture";
import { useDisposables } from "@/features/characters/shared/disposal";
import { useRefList } from "../kit/refs";
import type { Struck } from "../kit/struck";
import { useRoom } from "../kit/worn";
import { dieAt } from "./show";
import { DIE_LOOKS } from "./textures";

const DICE = [
  { x: -0.92, z: -0.22, size: 0.24, turn: 0.5 },
  { x: -0.74, z: 0.32, size: 0.14, turn: -0.35 },
  { x: 0.98, z: -0.3, size: 0.2, turn: -0.6 },
  { x: 0.52, z: 0.78, size: 0.1, turn: 0.9 },
];

/** Big ivory dice about her dais; they leap and tumble as she strikes her pose. */
export function Dice({ struck }: { struck: Struck }) {
  const pips = useCanvasTextures(DIE_LOOKS);
  const room = useRoom();
  const parts = useMemo(
    () => ({
      cube: new RoundedBoxGeometry(1, 1, 1, 5, 0.14),
      ivory: pips.map((map) => new MeshStandardMaterial({ map, roughness: 0.22, envMap: room, envMapIntensity: 0.45 })),
    }),
    [pips, room],
  );
  useDisposables(parts);
  const [dice, bind] = useRefList<Group>();
  useFrame(() => {
    const since = struck();
    DICE.forEach(({ size }, index) => {
      const die = dice.current[index];
      if (!die) return;
      const { up, quarters } = dieAt(index, since);
      die.position.y = size / 2 + up;
      die.rotation.set((quarters * Math.PI) / 2, 0, (Math.floor(quarters / 2) * Math.PI) / 2);
    });
  });
  return DICE.map(({ x, z, size, turn }, index) => (
    <group key={index} position={[x, 0, z]} rotation-y={turn}>
      <group ref={bind(index)} scale={size}>
        <mesh geometry={parts.cube} material={parts.ivory} castShadow />
      </group>
    </group>
  ));
}
