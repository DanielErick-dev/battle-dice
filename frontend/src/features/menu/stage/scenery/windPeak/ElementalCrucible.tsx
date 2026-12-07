"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import type { Group } from "three";
import { preloadProps, useFittedProp } from "@/features/characters/core/props";
import { useDisposal } from "../kit/dispose";
import { splitFloating } from "../kit/floatingPieces";
import { wave } from "../kit/motion";
import { useRefList } from "../kit/refs";
import { Elements } from "./Elements";
import { LeafSpiral } from "./LeafSpiral";
import { LowClouds } from "./LowClouds";
import { Waterfall } from "./Waterfall";
import { WindStreaks } from "./WindStreaks";

/** The Meshy crucible, the whole stage: its flat circle (this share up) under his feet, its middle (x, z) at his. */
const CRUCIBLE = { height: 1.5, floor: 0.41, centreX: 0.1, centreZ: 0.04 };
/** Loose pieces up in the air; only those on the crystal side drift (the tree's leaves on the other stay put). */
const LOOSE_ABOVE = 0.45;
const LOOSE_MIN_TRIANGLES = 15;
const CRYSTAL_SIDE_X = 0.25;
const BOB = 0.02;
const SPIN = 0.5;

preloadProps(["elementalCrucible"]);

/** Tenzai's stage in place of the rune pedestal: the crucible, its crystals drifting, the elements round him. */
export function ElementalCrucible() {
  const crucible = useFittedProp("elementalCrucible");
  const split = useMemo(() => {
    const { rest, pieces } = splitFloating(crucible.geometry, {
      above: LOOSE_ABOVE,
      minTriangles: LOOSE_MIN_TRIANGLES,
    });
    return {
      rest,
      drifting: pieces.filter(({ centre }) => centre.x > CRYSTAL_SIDE_X),
      still: pieces.filter(({ centre }) => centre.x <= CRYSTAL_SIDE_X),
    };
  }, [crucible.geometry]);
  useDisposal(
    useMemo(() => [split.rest, ...[...split.drifting, ...split.still].map(({ geometry }) => geometry)], [split]),
  );
  const [crystals, bind] = useRefList<Group>();

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    split.drifting.forEach(({ centre }, index) => {
      const crystal = crystals.current[index];
      if (!crystal) return;
      crystal.position.set(centre.x, centre.y + wave(t, BOB, 1 + (index % 3) * 0.2, index * 2.1), centre.z);
      crystal.rotation.y = t * SPIN * (index % 2 ? 1 : -0.7) + index;
    });
  });

  const { height, floor, centreX, centreZ } = CRUCIBLE;
  return (
    <group>
      <group position={[-height * centreX, -height * floor, -height * centreZ]} scale={height}>
        <mesh geometry={split.rest} material={crucible.material} castShadow receiveShadow />
        {split.still.map(({ geometry, centre }, index) => (
          <mesh key={index} geometry={geometry} material={crucible.material} position={centre} castShadow />
        ))}
        {split.drifting.map(({ geometry, centre }, index) => (
          <group key={index} ref={bind(index)} position={centre}>
            <mesh geometry={geometry} material={crucible.material} castShadow />
          </group>
        ))}
      </group>
      <Waterfall />
      <Elements />
      <LeafSpiral />
      <WindStreaks />
      <LowClouds />
    </group>
  );
}
