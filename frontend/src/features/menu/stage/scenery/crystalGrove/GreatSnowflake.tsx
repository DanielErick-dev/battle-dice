"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { ConeGeometry, type BufferGeometry, type Group, type MeshBasicMaterial } from "three";
import { uniform } from "@/features/shared/three/uniform";
import { useDisposables } from "@/features/characters/shared/disposal";
import { useSoftDisc } from "../kit/matchAssets";
import { GLOW } from "../kit/materials";
import { wave } from "../kit/motion";
import type { Struck } from "../kit/struck";
import { joined } from "../kit/turned";
import { flashAt, frozenAt } from "./blooming";
import { iceMaterial } from "../kit/ice";
import { FLAKE } from "./layout";

/** A great snowflake of clear ice hanging behind her, freezing outwards as her wand goes round. */
export function GreatSnowflake({ struck }: { struck: Struck }) {
  const disc = useSoftDisc();
  const flake = useMemo(
    () => ({ geometry: snowflakeGeometry(FLAKE.reach), ice: iceMaterial("0.02, 0.2, 0.36", "0.62, 0.9, 1.0") }),
    [],
  );
  useDisposables(flake);
  const hung = useRef<Group>(null);
  const halo = useRef<MeshBasicMaterial>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const since = struck();
    const [frozen, flash] = [frozenAt(since), flashAt(since)];
    uniform(flake.ice, "uTime").value = t;
    uniform(flake.ice, "uFrozen").value = frozen >= 1 ? 99 : frozen * FLAKE.reach * 1.1 - 0.02;
    uniform(flake.ice, "uFlash").value = flash;
    if (hung.current) {
      hung.current.rotation.set(0, wave(t, 0.1, 0.45), t * 0.05);
      hung.current.position.y = FLAKE.y + wave(t, 0.018, 0.8);
    }
    if (halo.current) halo.current.opacity = 0.1 + 0.2 * frozen + 0.45 * flash;
  });
  return (
    <>
      <mesh position={[0, FLAKE.y, FLAKE.z - 0.3]} renderOrder={-2}>
        <planeGeometry args={[3.4, 3.4]} />
        <meshBasicMaterial ref={halo} map={disc} color="#4fd8ff" {...GLOW} />
      </mesh>
      <group ref={hung} position={[0, FLAKE.y, FLAKE.z]}>
        <mesh geometry={flake.geometry} material={flake.ice} />
      </group>
    </>
  );
}

/** Where each arm branches: how far out, how long the pair of twigs, as shares of the arm. */
const TWIGS = [
  [0.3, 0.2],
  [0.48, 0.34],
  [0.66, 0.25],
  [0.82, 0.13],
] as const;

function snowflakeGeometry(reach: number): BufferGeometry {
  /** A long crystal from (x, y), leaning `lean` from upright: six flats, pointed at both ends. */
  const crystal = (x: number, y: number, long: number, thick: number, lean: number) => {
    const tip = new ConeGeometry(thick, long * 0.8, 6, 1, true).translate(0, long * 0.6, 0);
    const foot = new ConeGeometry(thick, long * 0.2, 6, 1, true).rotateX(Math.PI).translate(0, long * 0.1, 0);
    return joined([tip, foot]).scale(1, 1, 0.6).rotateZ(-lean).translate(x, y, 0);
  };
  const arm = () => [
    crystal(0, 0, reach, 0.034, 0),
    ...TWIGS.flatMap(([out, long]) =>
      [-1, 1].map((side) => crystal(0, out * reach, long * reach, 0.02, (side * Math.PI) / 3)),
    ),
    // The plates of the inner star, between one arm and the next.
    crystal(0, 0, reach * 0.36, 0.05, Math.PI / 6),
  ];
  return joined(Array.from({ length: 6 }, (_, index) => joined(arm()).rotateZ((index * Math.PI) / 3))).toNonIndexed();
}
