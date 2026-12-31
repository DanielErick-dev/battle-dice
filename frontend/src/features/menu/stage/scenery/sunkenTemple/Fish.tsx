"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { ConeGeometry, MeshStandardMaterial, Object3D, SphereGeometry, type InstancedMesh } from "three";
import { seededRandom } from "@/game/domain/core/random";
import { useDisposables } from "@/features/characters/shared/disposal";
import type { Struck } from "../kit/struck";
import { joined } from "../kit/turned";
import { SEA } from "./layout";
import { seaAt, swimAt, type Swimmer } from "./parting";

const place = new Object3D();

/** Golden fish going round in the sea, leaping across to the other half once he has parted it. */
export function Fish({ count, struck }: { count: number; struck: Struck }) {
  const fish = useMemo(
    () => ({
      body: joined([
        new SphereGeometry(0.028, 12, 8).scale(1.9, 0.85, 0.42),
        new ConeGeometry(0.024, 0.036, 4)
          .scale(1, 1, 0.25)
          .rotateZ(-Math.PI / 2)
          .translate(-0.06, 0, 0),
        new ConeGeometry(0.014, 0.026, 4).scale(1, 1, 0.25).translate(0.002, 0.027, 0),
      ]),
      scales: new MeshStandardMaterial({ color: "#ffb52e", emissive: "#8a4a05", roughness: 0.3, metalness: 0.6 }),
    }),
    [],
  );
  useDisposables(fish);
  const swimmers = useMemo(() => {
    const random = seededRandom(44);
    // In loose schools: a few follow each leader a little behind.
    return Array.from({ length: count }, (_, index): Swimmer & { size: number } => ({
      depth: 0.5 + (index % 3) * 0.24 + random() * 0.14,
      speed: 0.3 + (index % 3) * 0.05,
      offset: (index % 3) * 0.7 + random() * 0.42,
      size: 0.75 + random() * 0.6,
    }));
  }, [count]);
  const school = useRef<InstancedMesh>(null);

  useFrame(({ clock }) => {
    const mesh = school.current;
    if (!mesh) return;
    const t = clock.elapsedTime;
    const { gap } = seaAt(t, struck());
    swimmers.forEach((swimmer, index) => {
      const { angle, y, pitch, shown } = swimAt(swimmer, t, gap);
      const out = SEA.radius - 0.04;
      place.position.set(Math.sin(angle) * out, y, -Math.cos(angle) * out);
      // Nose along the way round, its tail beating from side to side.
      place.rotation.set(0, -angle + Math.sin(t * 13 + index * 2) * 0.22, pitch, "YZX");
      place.scale.setScalar(Math.max(0.001, shown * swimmer.size));
      place.updateMatrix();
      mesh.setMatrixAt(index, place.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });

  return <instancedMesh ref={school} args={[fish.body, fish.scales, count]} frustumCulled={false} renderOrder={3} />;
}
