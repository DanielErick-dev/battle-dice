"use client";

import { useMemo } from "react";
import { CylinderGeometry, ExtrudeGeometry, Shape, SphereGeometry, TorusGeometry } from "three";
import { useDisposables } from "@/features/characters/shared/disposal";
import { useSoftDisc } from "../kit/matchAssets";
import { GLOW } from "../kit/materials";
import { joined, turned } from "../kit/turned";
import { useWorn } from "../kit/worn";
import { TRIDENT } from "./layout";

/** Where the fork leaves the shaft, down from the middle point. */
const FORK = 0.72;

/** Gold that has lain on the sea bed: verdigris in its hollows. */
const METAL = {
  gold: {
    color: "#f2b548",
    emissive: "#3a2003",
    roughness: 0.2,
    metalness: 1,
    wear: { grime: "#1f6b5c", covered: 0.42, patch: 0.12, grain: 0.035, depth: 0.12, scratched: 0.6, mirrors: 0.45 },
  },
};

/** The great golden trident standing where the sea parts, a light behind it. */
export function Trident() {
  const disc = useSoftDisc();
  const trident = useMemo(() => tridentGeometry(), []);
  useDisposables(trident);
  const { gold } = useWorn(METAL);
  return (
    <group position-z={TRIDENT.z}>
      <mesh position={[0, TRIDENT.height * 0.72, -0.3]} renderOrder={-2}>
        <planeGeometry args={[3, 3]} />
        <meshBasicMaterial map={disc} color="#ffc65a" opacity={0.42} {...GLOW} />
      </mesh>
      <mesh geometry={trident} material={gold} />
    </group>
  );
}

function tridentGeometry() {
  const fork = TRIDENT.height - FORK;
  const blade = (x: number, foot: number, tip: number, wide: number) => {
    const shape = new Shape();
    shape.moveTo(x, tip);
    shape.lineTo(x + wide, tip - 0.2);
    shape.lineTo(x + wide * 0.36, tip - 0.155);
    shape.lineTo(x + wide * 0.3, foot);
    shape.lineTo(x - wide * 0.3, foot);
    shape.lineTo(x - wide * 0.36, tip - 0.155);
    shape.lineTo(x - wide, tip - 0.2);
    shape.closePath();
    return new ExtrudeGeometry(shape, {
      depth: 0.02,
      bevelThickness: 0.014,
      bevelSize: 0.01,
      bevelSegments: 2,
    }).translate(0, 0, -0.01);
  };
  // The two outer prongs spring out of one bow, open upwards.
  const bow = new TorusGeometry(0.3, 0.026, 12, 48, Math.PI).rotateZ(Math.PI).translate(0, fork + 0.32, 0);
  return joined([
    new CylinderGeometry(0.026, 0.032, fork + 0.1, 16).translate(0, (fork + 0.1) / 2, 0),
    bow,
    blade(0, fork, TRIDENT.height, 0.085),
    blade(-0.3, fork + 0.3, TRIDENT.height - 0.1, 0.07),
    blade(0.3, fork + 0.3, TRIDENT.height - 0.1, 0.07),
    new SphereGeometry(0.062, 20, 14).translate(0, fork, 0),
    ...[0.55, 0.8].map((share) =>
      turned([
        [0.026, -0.035],
        [0.05, -0.02],
        [0.056, 0],
        [0.05, 0.02],
        [0.026, 0.035],
      ]).translate(0, fork * share, 0),
    ),
  ]);
}
