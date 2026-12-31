"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  CatmullRomCurve3,
  Color,
  DoubleSide,
  MeshStandardMaterial,
  Object3D,
  Shape,
  ShapeGeometry,
  TubeGeometry,
  Vector3,
  type InstancedMesh,
} from "three";
import { clamp01, easeOutBack } from "@/features/characters/shared/easing";
import { seededRandom } from "@/game/domain/core/random";
import { useDisposables } from "@/features/characters/shared/disposal";
import { ABOVE_FLOOR } from "../kit/geometry";
import type { Struck } from "../kit/struck";
import { ivyAt } from "./weighing";

const LEAVES = 150;
const place = new Object3D();

/** Ivy winding up a column from its foot, its leaves opening one after another once the column stands. */
export function Ivy({
  radius,
  height,
  seed,
  struck,
}: {
  radius: number;
  height: number;
  seed: number;
  struck: Struck;
}) {
  const { vine, leaf, bark, green, leaves } = useMemo(() => {
    const random = seededRandom(seed);
    const way = seed % 2 ? 1 : -1;
    const start = random() * 6;
    const curve = new CatmullRomCurve3(
      Array.from({ length: 26 }, (_, step) => {
        const up = step / 25;
        const angle = start + way * up * 7.5 + Math.sin(up * 17) * 0.25;
        const out = radius * (1.5 - 0.42 * Math.min(1, up * 7)) + 0.006;
        return new Vector3(Math.cos(angle) * out, up * height, Math.sin(angle) * out);
      }),
    );
    const heart = new Shape();
    heart.moveTo(0, 0);
    heart.bezierCurveTo(0.5, -0.25, 0.75, 0.25, 0.42, 0.5);
    heart.bezierCurveTo(0.3, 0.75, 0.1, 0.8, 0, 1.1);
    heart.bezierCurveTo(-0.1, 0.8, -0.3, 0.75, -0.42, 0.5);
    heart.bezierCurveTo(-0.75, 0.25, -0.5, -0.25, 0, 0);
    return {
      vine: new TubeGeometry(curve, 120, 0.0055, 5),
      leaf: new ShapeGeometry(heart, 5),
      bark: new MeshStandardMaterial({ color: "#4a3a24", roughness: 0.95, clippingPlanes: ABOVE_FLOOR }),
      green: new MeshStandardMaterial({ roughness: 0.55, side: DoubleSide, clippingPlanes: ABOVE_FLOOR }),
      leaves: Array.from({ length: LEAVES }, (_, index) => {
        const up = (index + random() * 0.8) / LEAVES;
        const at = curve.getPointAt(Math.min(1, up));
        const angle = Math.atan2(at.z, at.x) + (random() - 0.5) * 0.7;
        return {
          up,
          at: at.setY(at.y + (random() - 0.5) * 0.05),
          angle,
          droop: 0.35 + random() * 0.5,
          roll: (random() - 0.5) * 1.8 + Math.PI,
          size: (0.034 + random() * 0.03) * (1 - 0.45 * up),
          shade: new Color("#2c5a26").lerp(new Color("#8fae4a"), random() ** 2),
        };
      }),
    };
  }, [radius, height, seed]);
  useDisposables(useMemo(() => [vine, leaf, bark, green], [vine, leaf, bark, green]));
  const bed = useRef<InstancedMesh>(null);

  useFrame(({ clock }) => {
    const mesh = bed.current;
    if (!mesh) return;
    const grown = ivyAt(struck());
    leaves.forEach(({ up, at, angle, droop, roll, size, shade }, index) => {
      const open = easeOutBack(clamp01((grown - up) * 7));
      place.position.copy(at);
      place.rotation.set(-droop + Math.sin(clock.elapsedTime * 1.3 + index) * 0.06, Math.PI / 2 - angle, roll, "YXZ");
      place.scale.setScalar(Math.max(0.0001, size * open));
      place.updateMatrix();
      mesh.setMatrixAt(index, place.matrix);
      if (!mesh.userData.painted) mesh.setColorAt(index, shade);
    });
    mesh.userData.painted = true;
    mesh.instanceMatrix.needsUpdate = true;
    // Only the stem the leaves have reached.
    vine.setDrawRange(0, Math.floor(120 * Math.min(1, grown)) * 5 * 6);
  });

  return (
    <>
      <mesh geometry={vine} material={bark} />
      <instancedMesh ref={bed} args={[leaf, green, LEAVES]} frustumCulled={false} castShadow />
    </>
  );
}
