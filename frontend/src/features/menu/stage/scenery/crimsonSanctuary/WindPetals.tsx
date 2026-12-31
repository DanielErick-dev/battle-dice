"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { DoubleSide, MeshStandardMaterial, Object3D, type InstancedMesh } from "three";
import { seededRandom } from "@/game/domain/core/random";
import { petalGeometry } from "@/features/characters/shared/petal";
import { useDisposables } from "@/features/characters/shared/disposal";
import { blow, type WindPetal } from "./petalWind";

const TOP = 2.2;
/** Longest step a petal takes at once, after a tab left in the background. */
const LONGEST_STEP = 0.05;

/** Rose petals lying on the marble and drifting over it, picked up by each gust (see petalWind). */
export function WindPetals({ count, radius }: { count: number; radius: number }) {
  const mesh = useRef<InstancedMesh>(null);
  const look = useMemo(
    () => ({
      geometry: petalGeometry(0.06),
      material: new MeshStandardMaterial({ color: "#c0142f", roughness: 0.5, side: DoubleSide }),
    }),
    [],
  );
  useDisposables(look);
  const petals = useMemo(() => {
    const random = seededRandom(113);
    return Array.from({ length: count }, (_, index): WindPetal => {
      const angle = random() * Math.PI * 2;
      const out = (0.35 + 0.6 * Math.sqrt(random())) * radius;
      return {
        x: Math.sin(angle) * out,
        // Half of them already lie there.
        y: index % 2 ? random() * TOP : 0,
        z: Math.cos(angle) * out,
        vx: 0,
        vy: 0,
        vz: 0,
        phase: random() * Math.PI * 2,
        turned: random() * Math.PI,
      };
    });
  }, [count, radius]);
  const dummy = useMemo(() => new Object3D(), []);

  useFrame(({ clock }, delta) => {
    const instances = mesh.current;
    if (!instances) return;
    petals.forEach((petal, index) => {
      blow(petal, Math.min(LONGEST_STEP, delta), clock.elapsedTime, { radius, top: TOP });
      // Tumbling in the air, it flattens out as it nears the floor.
      const flat = Math.min(1, petal.y * 5);
      dummy.position.set(petal.x, petal.y + 0.008, petal.z);
      dummy.rotation.set(
        -Math.PI / 2 + Math.sin(petal.turned) * 1.2 * flat,
        Math.cos(petal.turned * 0.7) * flat,
        petal.phase + petal.turned,
      );
      dummy.updateMatrix();
      instances.setMatrixAt(index, dummy.matrix);
    });
    instances.instanceMatrix.needsUpdate = true;
  });

  return <instancedMesh ref={mesh} args={[look.geometry, look.material, count]} frustumCulled={false} />;
}
