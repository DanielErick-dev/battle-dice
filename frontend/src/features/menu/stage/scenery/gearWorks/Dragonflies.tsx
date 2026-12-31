"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  CylinderGeometry,
  DoubleSide,
  MeshStandardMaterial,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type Group,
  type Material,
} from "three";
import { useDisposables } from "@/features/characters/shared/disposal";
import type { Struck } from "../kit/struck";
import { joined } from "../kit/turned";
import { livedAt } from "./clockwork";

/** Each one's round: about where, how wide and high, how quick, and where on it it starts. */
const ROUNDS = [
  { x: 0.1, y: 1.75, z: 0.1, wide: 1.05, deep: 0.6, rise: 0.2, pace: 0.5, from: 0, size: 1.7 },
  { x: -0.2, y: 1.1, z: 0.35, wide: 1.15, deep: 0.5, rise: 0.28, pace: -0.42, from: 2.1, size: 1.45 },
  { x: 0.1, y: 0.62, z: 0.4, wide: 1.2, deep: 0.6, rise: 0.16, pace: 0.36, from: 4.2, size: 1.3 },
] as const;
type Round = (typeof ROUNDS)[number];

const WING_BEAT = 52;

/** Clockwork dragonflies on their rounds of the works, flying tail first while time runs back. */
export function Dragonflies({ brass, struck }: { brass: Material; struck: Struck }) {
  const parts = useMemo(() => dragonflyParts(), []);
  useDisposables(parts);
  return ROUNDS.map((round) => (
    <Dragonfly key={round.from} round={round} brass={brass} parts={parts} struck={struck} />
  ));
}

function Dragonfly({
  round,
  brass,
  parts: { body, wing, gauze, eyes, lit },
  struck,
}: {
  round: Round;
  brass: Material;
  parts: ReturnType<typeof dragonflyParts>;
  struck: Struck;
}) {
  const insect = useRef<Group>(null);
  const wings = useRef<Group>(null);
  const [at, ahead] = useMemo(() => [new Vector3(), new Vector3()], []);

  useFrame(() => {
    if (!insect.current || !wings.current) return;
    const lived = livedAt(struck());
    along(round, lived, at);
    along(round, lived + 0.05, ahead).sub(at);
    insect.current.position.copy(at);
    const bank = Math.sin(lived * round.pace * 3 + round.from) * 0.3;
    insect.current.rotation.set(
      -Math.atan2(ahead.y, Math.hypot(ahead.x, ahead.z)),
      Math.atan2(ahead.x, ahead.z),
      bank,
      "YXZ",
    );
    wings.current.children.forEach((pair, index) => {
      const lift = Math.sin(lived * WING_BEAT + (index >> 1) * 1.9) * 0.5;
      pair.rotation.z = (index % 2 ? -1 : 1) * lift;
    });
  });

  return (
    <group ref={insect} scale={round.size}>
      <mesh geometry={body} material={brass} />
      <mesh geometry={eyes} material={lit} />
      <group ref={wings} position-y={0.012}>
        {[0.024, 0.004].flatMap((z, row) =>
          [1, -1].map((side) => (
            <group key={`${z}${side}`} position={[side * 0.006, 0, z]}>
              <mesh
                geometry={wing}
                material={gauze}
                scale-x={side * (row ? 0.88 : 1)}
                rotation-y={side * (row ? 0.22 : -0.12)}
              />
            </group>
          )),
        )}
      </group>
    </group>
  );
}

/** A dragonfly's round: a loop that hangs in the air here and there, as they do, and darts on. */
function along({ x, y, z, wide, deep, rise, pace, from }: Round, lived: number, into: Vector3): Vector3 {
  const turn = from + lived * pace + Math.sin(lived * pace * 4) * 0.2;
  return into.set(
    x + Math.cos(turn) * wide,
    y + Math.sin(turn * 2 + from) * rise + Math.sin(lived * 2.3 + from) * 0.015,
    z + Math.sin(turn) * deep,
  );
}

/** One facing +Z, some 18 cm (before its round's size) long against his 1.7: a jointed brass body and four wings of blue gauze. */
function dragonflyParts() {
  const leaf = new Shape();
  leaf.moveTo(0, -0.005);
  leaf.bezierCurveTo(0.04, -0.022, 0.1, -0.022, 0.125, -0.006);
  leaf.bezierCurveTo(0.132, 0.002, 0.12, 0.008, 0.1, 0.009);
  leaf.lineTo(0, 0.005);
  const joints = Array.from({ length: 7 }, (_, index) => index);
  return {
    body: joined([
      new SphereGeometry(0.011, 12, 8).translate(0, 0.002, 0.05),
      new SphereGeometry(0.016, 14, 10).scale(0.9, 1, 1.5).translate(0, 0, 0.018),
      new TorusGeometry(0.0135, 0.0022, 6, 18).translate(0, 0, 0.026),
      ...joints.map((joint) =>
        new CylinderGeometry(0.0056 - joint * 0.0004, 0.0068 - joint * 0.0004, 0.0145, 8)
          .rotateX(Math.PI / 2)
          .translate(0, -joint * joint * 0.0003, -0.012 - joint * 0.0155),
      ),
      new SphereGeometry(0.006, 8, 6).translate(0, -0.014, -0.122),
    ]),
    eyes: joined([1, -1].map((side) => new SphereGeometry(0.0072, 10, 8).translate(side * 0.0085, 0.006, 0.055))),
    wing: new ShapeGeometry(leaf, 8).rotateX(-Math.PI / 2),
    lit: new MeshStandardMaterial({ color: "#0b2b4a", emissive: "#4fb4ff", emissiveIntensity: 2.2, roughness: 0.2 }),
    gauze: new MeshStandardMaterial({
      color: "#bfe4ff",
      emissive: "#2f7fc0",
      metalness: 0.6,
      roughness: 0.25,
      transparent: true,
      opacity: 0.5,
      side: DoubleSide,
      depthWrite: false,
    }),
  };
}
