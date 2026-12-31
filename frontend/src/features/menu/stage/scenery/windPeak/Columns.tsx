"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { CylinderGeometry, type Group, type Mesh } from "three";
import { noise } from "@/features/characters/shared/hash";
import { useDisposables } from "@/features/characters/shared/disposal";
import { useFittedProp } from "../kit/matchAssets";
import { wave } from "../kit/motion";
import { useRefList } from "../kit/refs";
import type { Struck } from "../kit/struck";
import { useWorn } from "../kit/worn";
import { COLUMNS, GROUND } from "./layout";
import { columnAt, surgeOf } from "./peak";

const LOOKS = {
  basalt: {
    color: "#47463f",
    roughness: 0.9,
    flatShading: true,
    wear: { grime: "#34451c", covered: 0.36, patch: 0.2, grain: 0.035, depth: 0.8, mirrors: 0.3 },
  },
} as const;

/** A hexagonal shaft's half-width; they stand packed like a honeycomb. */
const SHAFT = 0.092;
const TALL = 0.86;
/** Stones the earth holds up over them: across, up, back, size. */
const STONES = [
  [0.02, 1.05, -0.02, 0.2],
  [0.3, 0.82, 0.12, 0.11],
  [-0.24, 0.86, 0.1, 0.09],
] as const;

/** Rows of a honeycomb, each column with how tall it may stand: highest in the middle and at the back. */
const HONEYCOMB = [-2, -1, 0, 1, 2].flatMap((row) =>
  [-2, -1, 0, 1, 2].flatMap((place) => {
    const x = (place + (row % 2 ? 0.5 : 0)) * SHAFT * 1.76;
    const z = row * SHAFT * 1.53;
    const out = Math.hypot(x, z);
    return out > 0.33 ? [] : [{ x, z, tall: TALL * (1 - out * 1.7) * (0.75 + noise(row * 7 + place) * 0.4) }];
  }),
);

/** Basalt columns that breathe up and down out of the ground, and the stones they hold in the air. */
export function Columns({ struck }: { struck: Struck }) {
  const { basalt } = useWorn(LOOKS);
  const shaft = useMemo(() => new CylinderGeometry(SHAFT * 0.97, SHAFT, TALL, 6, 6).translate(0, -TALL / 2, 0), []);
  useDisposables(shaft);
  const boulder = useFittedProp("tenzaiBoulder");
  const [columns, bindColumn] = useRefList<Mesh>();
  const [stones, bindStone] = useRefList<Group>();

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const surge = surgeOf("earth", struck());
    HONEYCOMB.forEach(({ tall }, index) => {
      const column = columns.current[index];
      if (column) column.position.y = tall * columnAt(index, t, surge);
    });
    STONES.forEach(([, up], index) => {
      const stone = stones.current[index];
      if (!stone) return;
      stone.position.y = up + wave(t, 0.035, 0.9, index * 2) + surge * 0.22;
      stone.rotation.set(wave(t, 0.2, 0.4, index), t * (0.25 + 0.1 * index) + surge * 2, 0);
    });
  });

  return (
    <group position={[COLUMNS.x, GROUND, COLUMNS.z]}>
      {HONEYCOMB.map(({ x, z }, index) => (
        <mesh
          key={index}
          ref={bindColumn(index)}
          geometry={shaft}
          material={basalt}
          position={[x, 0, z]}
          castShadow
          receiveShadow
        />
      ))}
      {STONES.map(([x, , z, size], index) => (
        <group key={index} ref={bindStone(index)} position-x={x} position-z={z}>
          <mesh
            geometry={boulder.geometry}
            material={boulder.material}
            scale={size}
            position-y={-size / 2}
            castShadow
          />
        </group>
      ))}
    </group>
  );
}
