"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { DoubleSide, MeshStandardMaterial, Object3D, type BufferGeometry, type InstancedMesh } from "three";
import { useDisposables } from "@/features/characters/shared/disposal";
import type { Struck } from "../kit/struck";
import { grownAt } from "./growing";
import { BITE, CORN, SUNFLOWERS } from "./layout";
import { cornPlant, sunflower } from "./plants";

/** Corn and sunflowers, sprouts until his hoe bites: then they shoot up, nearest first. */
export function Crops({ struck }: { struck: Struck }) {
  const parts = useMemo(
    () => ({
      corn: cornPlant(5),
      flower: sunflower(9),
      leaf: new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 0.62 }),
    }),
    [],
  );
  useDisposables(parts);
  return (
    <>
      <Row geometry={parts.corn} material={parts.leaf} plants={CORN} struck={struck} />
      <Row geometry={parts.flower} material={parts.leaf} plants={SUNFLOWERS} struck={struck} />
    </>
  );
}

function Row({
  geometry,
  material,
  plants,
  struck,
}: {
  geometry: BufferGeometry;
  material: MeshStandardMaterial;
  plants: typeof CORN;
  struck: Struck;
}) {
  const mesh = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Object3D(), []);
  useFrame(({ clock }) => {
    const row = mesh.current;
    if (!row) return;
    const t = clock.elapsedTime;
    const since = struck();
    plants.forEach(({ x, z, height, turn }, index) => {
      const away = Math.hypot(x - BITE.x, z - BITE.z);
      const grown = grownAt(since, away);
      // One breeze passing over them all, left to right.
      const breeze = Math.sin(t * 1.3 - x * 1.8 + z) * 0.045 + Math.sin(t * 3.1 + index) * 0.012;
      dummy.position.set(x, 0, z);
      dummy.rotation.set(breeze * 0.4, turn, -breeze);
      dummy.scale.set(height * (0.3 + 0.7 * grown), height * grown, height * (0.3 + 0.7 * grown));
      dummy.updateMatrix();
      row.setMatrixAt(index, dummy.matrix);
    });
    row.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={mesh} args={[geometry, material, plants.length]} castShadow frustumCulled={false} />;
}
