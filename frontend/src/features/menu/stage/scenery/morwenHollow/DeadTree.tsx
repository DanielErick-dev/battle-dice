"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { MeshPhysicalMaterial, MeshStandardMaterial, Vector3, type Group, type Material } from "three";
import { seededRandom } from "@/game/domain/core/random";
import { useDisposables } from "@/features/characters/shared/disposal";
import { Silk } from "../kit/matchAssets";
import type { Struck } from "../kit/struck";
import { useWorn } from "../kit/worn";
import { boilAt } from "./calling";
import { growDeadTree } from "./deadTree";
import { TREE } from "./layout";

const LOOKS = {
  bark: {
    color: "#3a2c2c",
    roughness: 0.82,
    metalness: 0,
    wear: { grime: "#120b0d", covered: 0.4, patch: 0.22, grain: 0.045, depth: 1, mirrors: 0.35 },
  },
};

/** Jars of blood-light on cords, each from a bough (in the tree's own space) and `cord` long. */
const JARS = [
  { x: 1.57, y: 1.76, z: 0.16, cord: 0.34, size: 0.055 },
  { x: -0.4, y: 1.42, z: 0.2, cord: 0.3, size: 0.06 },
  { x: -0.6, y: 1.5, z: 0.26, cord: 0.62, size: 0.045 },
];

/** Where the web is spun: its hub, and the points on the boughs its spokes are tied to. */
const WEB = {
  hub: [0.2, 1.72, 0.03],
  spokes: [
    [0.14, 1.42, 0.02],
    [0.3, 1.74, 0.04],
    [0.4, 1.88, 0.05],
    [0.26, 1.98, 0.05],
    [-0.02, 2.0, 0.04],
    [-0.12, 1.8, 0.02],
    [-0.1, 1.5, 0.03],
  ],
  rounds: 7,
} as const;

/** The dead tree over her shoulder, a web in its fork and jars of light swinging from its boughs. */
export function DeadTree({ struck }: { struck: Struck }) {
  const { bark } = useWorn(LOOKS);
  const tree = useMemo(() => growDeadTree(seededRandom(59)), []);
  useDisposables(tree);
  const web = useMemo(() => spinWeb(), []);
  useEffect(() => () => web.dispose(), [web]);
  const jars = useMemo(() => {
    const light = new MeshStandardMaterial({ color: "#2a0206", emissive: "#ff1a22", toneMapped: false });
    return {
      light,
      glass: new MeshPhysicalMaterial({ color: "#ffb0a8", transparent: true, opacity: 0.24, roughness: 0.08 }),
      cord: new MeshStandardMaterial({ color: "#1c1210", roughness: 1 }),
      burn: (power: number) => void (light.emissiveIntensity = power),
    };
  }, []);
  useEffect(
    () => () => [jars.light, jars.glass, jars.cord].forEach((material: Material) => material.dispose()),
    [jars],
  );
  const swings = useRef<(Group | null)[]>([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const boil = boilAt(struck());
    jars.burn(1.3 + 0.25 * Math.sin(t * 2.3) + boil * 2);
    swings.current.forEach((swing, index) => {
      if (swing) swing.rotation.z = (0.07 + boil * 0.22) * Math.sin(t * (1.7 + index * 0.3) + index * 2);
    });
  });
  return (
    <group position={[TREE.x, 0, TREE.z]}>
      <mesh geometry={tree} material={bark} castShadow receiveShadow />
      <primitive object={web.lines} />
      {JARS.map(({ x, y, z, cord, size }, index) => (
        <group key={index} ref={(group) => void (swings.current[index] = group)} position={[x, y, z]}>
          <mesh material={jars.cord} position-y={-cord / 2}>
            <cylinderGeometry args={[0.003, 0.003, cord, 4]} />
          </mesh>
          <mesh material={jars.cord} position-y={-cord}>
            <cylinderGeometry args={[size * 0.5, size * 0.5, size * 0.35, 12]} />
          </mesh>
          <mesh material={jars.light} position-y={-cord - size * 1.15} scale={[size * 0.55, size * 0.7, size * 0.55]}>
            <sphereGeometry args={[1, 14, 10]} />
          </mesh>
          <mesh material={jars.glass} position-y={-cord - size * 1.1} scale={[size, size * 1.12, size]}>
            <sphereGeometry args={[1, 18, 14]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function spinWeb(): Silk {
  const silk = new Silk("#e6d8d4", 0.3);
  const hub = new Vector3(...WEB.hub);
  const spokes = WEB.spokes.map((spoke) => new Vector3(...spoke));
  silk.begin();
  for (const spoke of spokes) silk.thread(hub, spoke, { sag: 0, threads: 1, spread: 0, thickness: 0.0016 }, 0);
  for (let round = 1; round <= WEB.rounds; round++)
    spokes.forEach((spoke, index) => {
      const share = round / (WEB.rounds + 0.6);
      const next = spokes[(index + 1) % spokes.length]!;
      const [a, b] = [hub.clone().lerp(spoke, share), hub.clone().lerp(next, share)];
      const middle = a.clone().lerp(b, 0.5).lerp(hub, 0.12);
      silk.stick(a, middle, 0.0013);
      silk.stick(middle, b, 0.0013);
    });
  silk.end();
  return silk;
}
