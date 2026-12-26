"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import { DoubleSide, Object3D as Dummy, ShapeGeometry, type InstancedMesh } from "three";
import { additiveMaterial } from "../shared/additive";
import { useDisposables } from "../shared/disposal";
import { heartShape } from "../enchantress/anchors";

const HEARTS = 5;

/** Little hearts drifting up off a beast that has just been fed; `strength` fades them in and out. */
export function LoveHearts({ strength, height }: { strength: RefObject<number>; height: number }) {
  const mesh = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Dummy(), []);
  const parts = useMemo(
    () => ({
      geometry: new ShapeGeometry(heartShape(), 8),
      material: additiveMaterial({ color: "#ff5fa2", side: DoubleSide }),
    }),
    [],
  );
  useDisposables(parts);
  useFrame(({ clock, camera }) => {
    const hearts = mesh.current;
    if (!hearts) return;
    const amount = strength.current;
    hearts.visible = amount > 0.02;
    if (!hearts.visible) return;
    for (let index = 0; index < HEARTS; index++) {
      const t = (clock.elapsedTime * 0.42 + index / HEARTS) % 1;
      dummy.position.set(
        Math.sin(index * 2.4 + clock.elapsedTime) * 0.35,
        height + t * 1.3,
        Math.cos(index * 2.4) * 0.35,
      );
      dummy.quaternion.copy(camera.quaternion);
      if (hearts.parent) dummy.quaternion.premultiply(hearts.parent.quaternion.clone().invert());
      dummy.scale.setScalar(0.34 * Math.sin(Math.PI * t) * amount);
      dummy.updateMatrix();
      hearts.setMatrixAt(index, dummy.matrix);
    }
    hearts.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={mesh} args={[parts.geometry, parts.material, HEARTS]} frustumCulled={false} />;
}
