"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import { Color, DoubleSide, Object3D, type InstancedMesh } from "three";
import { jitter } from "@/features/characters/shared/hash";

const TOP = 5;
const SPREAD = { x: 9, z: 5 };
const GOLDS = ["#fbbf24", "#fde68a", "#f59e0b", "#fff7ed"];

/** Paper slips falling over the podium, in gold and the champion's colour. */
export function Confetti({ color, count }: { color: string; count: number }) {
  const mesh = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Object3D(), []);
  const slips = useMemo(
    () =>
      Array.from({ length: count }, (_, index) => ({
        x: (jitter(index, 1) - 0.5) * SPREAD.x,
        z: (jitter(index, 2) - 0.6) * SPREAD.z,
        drop: jitter(index, 3) * TOP,
        speed: 0.45 + jitter(index, 4) * 0.5,
        phase: jitter(index, 5) * Math.PI * 2,
        tumble: 1.5 + jitter(index, 6) * 3,
      })),
    [count],
  );

  useLayoutEffect(() => {
    const palette = [...GOLDS, color, color].map((tint) => new Color(tint));
    slips.forEach((_, index) => {
      const tint = palette[index % palette.length];
      if (tint) mesh.current?.setColorAt(index, tint);
    });
    if (mesh.current?.instanceColor) mesh.current.instanceColor.needsUpdate = true;
  }, [slips, color]);

  useFrame(({ clock }) => {
    const node = mesh.current;
    if (!node) return;
    const now = clock.elapsedTime;
    slips.forEach(({ x, z, drop, speed, phase, tumble }, index) => {
      dummy.position.set(
        x + Math.sin(now * 1.1 + phase) * 0.25,
        TOP - ((drop + now * speed) % TOP),
        z + Math.cos(now * 0.9 + phase) * 0.15,
      );
      dummy.rotation.set(now * tumble + phase, phase, now * tumble * 0.6);
      dummy.updateMatrix();
      node.setMatrixAt(index, dummy.matrix);
    });
    node.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh key={count} ref={mesh} args={[undefined, undefined, count]} frustumCulled={false}>
      <planeGeometry args={[0.05, 0.085]} />
      <meshStandardMaterial side={DoubleSide} roughness={0.45} metalness={0.15} />
    </instancedMesh>
  );
}
