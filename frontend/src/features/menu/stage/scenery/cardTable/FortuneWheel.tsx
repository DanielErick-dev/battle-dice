"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
  type Group,
} from "three";
import { useCanvasTexture } from "@/features/shared/three/canvasTexture";
import { useDisposables } from "@/features/characters/shared/disposal";
import type { Struck } from "../kit/struck";
import { joined, turned } from "../kit/turned";
import { useRoom, useWorn } from "../kit/worn";
import { Bulbs } from "./Bulbs";
import { WHEEL } from "./layout";
import { pointerAt, wheelAt } from "./show";
import { WHEEL_FACE } from "./textures";

const { radius: R, wedges } = WHEEL;
const TAU = Math.PI * 2;

const LOOKS = {
  brass: {
    color: "#c2923a",
    roughness: 0.28,
    metalness: 0.92,
    wear: { grime: "#2a1608", covered: 0.33, patch: 0.14, grain: 0.022, depth: 0.5, scratched: 0.6 },
  },
  lacquer: {
    color: "#4a0612",
    roughness: 0.25,
    metalness: 0.1,
    wear: { grime: "#150406", covered: 0.35, patch: 0.2, grain: 0.03, depth: 0.12, scratched: 0.5, mirrors: 0.7 },
  },
} as const;

/** The bulbs set in the fixed ring round it. */
const RING = Array.from({ length: 32 }, (_, index) => {
  const angle = (index / 32) * TAU;
  return [Math.cos(angle) * R * 1.085, Math.sin(angle) * R * 1.085, 0.045] as const;
});

/** The wheel of fortune: flung round as the curtain opens, pegs clacking under its pointer, never at rest for long. */
export function FortuneWheel({ struck }: { struck: Struck }) {
  const { brass, lacquer } = useWorn(LOOKS);
  const face = useCanvasTexture(WHEEL_FACE);
  const room = useRoom();
  const parts = useMemo(
    () => ({
      face: new CircleGeometry(R * 0.97, 96),
      painted: new MeshStandardMaterial({
        map: face,
        roughness: 0.3,
        metalness: 0.15,
        envMap: room,
        envMapIntensity: 0.5,
      }),
      metal: joined([
        new TorusGeometry(R * 0.97, 0.018, 12, 96),
        new TorusGeometry(R * 0.36, 0.008, 8, 64).translate(0, 0, 0.004),
        turned([
          [0.001, 0.09],
          [0.035, 0.085],
          [0.05, 0.06],
          [0.1, 0.05],
          [0.125, 0.02],
          [0.13, 0],
        ]).rotateX(Math.PI / 2),
        ...Array.from({ length: wedges }, (_, index) => {
          const angle = Math.PI / 2 + (index / wedges) * TAU;
          return new CylinderGeometry(0.009, 0.011, 0.06, 8)
            .rotateX(Math.PI / 2)
            .translate(Math.cos(angle) * R * 0.92, Math.sin(angle) * R * 0.92, 0.03);
        }),
      ]),
      ring: new TorusGeometry(R * 1.085, 0.06, 14, 96).scale(1, 1, 0.55),
      trim: joined([1.01, 1.165].map((out) => new TorusGeometry(R * out, 0.012, 10, 96).translate(0, 0, 0.012))),
      legs: joined(
        [-1, 1].map((side) =>
          new CylinderGeometry(0.045, 0.065, WHEEL.y + 0.2, 12)
            .translate(0, -(WHEEL.y + 0.2) / 2, 0)
            .rotateZ(side * 0.38)
            .translate(0, 0, -0.08),
        ),
      ),
      pointer: joined([
        new ConeGeometry(0.045, 0.2, 4).scale(1, 1, 0.4).rotateX(Math.PI).translate(0, -0.08, 0),
        new SphereGeometry(0.04, 16, 12),
      ]),
    }),
    [face, room],
  );
  useDisposables(parts);
  const wheel = useRef<Group>(null);
  const pointer = useRef<Group>(null);
  useFrame(() => {
    const since = struck();
    wheel.current?.rotation.set(0, 0, -wheelAt(since));
    pointer.current?.rotation.set(0, 0, -pointerAt(since));
  });
  return (
    <group position={[0, WHEEL.y, WHEEL.z]}>
      <mesh geometry={parts.legs} material={lacquer} />
      <group ref={wheel}>
        <mesh geometry={parts.face} material={parts.painted} />
        <mesh geometry={parts.metal} material={brass} />
      </group>
      <mesh geometry={parts.ring} material={lacquer} />
      <mesh geometry={parts.trim} material={brass} />
      <group ref={pointer} position={[0, R * 1.1, 0.09]}>
        <mesh geometry={parts.pointer} material={brass} />
      </group>
      <Bulbs places={RING} struck={struck} />
    </group>
  );
}
