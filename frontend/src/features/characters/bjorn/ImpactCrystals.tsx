"use client";

import { useFrame } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import type { Group } from "three";
import { useFittedProp, type PropId } from "../core/props";
import { clamp01, easeOutBack } from "../shared/easing";

/** Crystals bursting up where his fist struck, in shares of his height round that spot; `delay` after the blow. */
const CRYSTALS: readonly {
  prop: PropId;
  x: number;
  z: number;
  height: number;
  turn: number;
  tilt: number;
  delay: number;
}[] = [
  { prop: "frostCluster", x: 0, z: 0, height: 0.2, turn: 0.4, tilt: 0, delay: 0 },
  { prop: "frostSpire", x: 0.09, z: -0.07, height: 0.3, turn: 1.1, tilt: 0.22, delay: 0.06 },
  { prop: "frostCluster", x: -0.08, z: 0.08, height: 0.11, turn: 2.6, tilt: -0.18, delay: 0.12 },
  { prop: "frostSpire", x: -0.04, z: -0.11, height: 0.17, turn: 4.2, tilt: -0.3, delay: 0.16 },
];
const GROW_SECONDS = 0.28;

/** The crystals stay once grown: unlike the frost round them, they don't melt when the intro ends. */
export function ImpactCrystals({ since }: { since: RefObject<number | null> }) {
  const cluster = useFittedProp("frostCluster");
  const spire = useFittedProp("frostSpire");
  const pieces = useRef<(Group | null)[]>([]);

  useFrame(() => {
    const elapsed = since.current;
    CRYSTALS.forEach(({ height, delay }, index) => {
      const piece = pieces.current[index];
      if (!piece) return;
      const grown = elapsed === null ? 0 : easeOutBack(clamp01((elapsed - delay) / GROW_SECONDS));
      piece.visible = grown > 0.01;
      piece.scale.setScalar(Math.max(0.001, height * grown));
    });
  });

  return (
    <>
      {CRYSTALS.map(({ prop, x, z, turn, tilt }, index) => {
        const { geometry, material } = prop === "frostCluster" ? cluster : spire;
        return (
          <group
            key={index}
            ref={(group) => {
              pieces.current[index] = group;
            }}
            position={[x, -0.01, z]}
            rotation={[tilt, turn, tilt * 0.5]}
            visible={false}
          >
            <mesh geometry={geometry} material={material} castShadow receiveShadow />
          </group>
        );
      })}
    </>
  );
}
