"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Object3D, type BufferGeometry, type InstancedMesh, type Material } from "three";

/** One of many copies of a small thing; `sway` is how far it rocks (radians), in its own time (`phase`). */
export interface Placed {
  x: number;
  y?: number;
  z: number;
  size: number | readonly [number, number, number];
  turn?: number;
  /** Tipped forward and sideways, before it's turned. */
  tilt?: number;
  lean?: number;
  sway?: number;
  phase?: number;
}

/** Many copies in one draw: a mirrored dais draws everything twice, so loose small meshes add up. */
export function Scattered({
  geometry,
  material,
  things,
}: {
  geometry: BufferGeometry;
  material: Material;
  things: readonly Placed[];
}) {
  const mesh = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => {
    const made = new Object3D();
    made.rotation.order = "ZYX";
    return made;
  }, []);
  useFrame(({ clock }) => {
    const instances = mesh.current;
    if (!instances) return;
    things.forEach(({ x, y = 0, z, size, turn = 0, tilt = 0, lean = 0, sway = 0, phase = 0 }, index) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(tilt, turn, lean + sway * Math.sin(clock.elapsedTime * 1.1 + phase));
      if (typeof size === "number") dummy.scale.setScalar(size);
      else dummy.scale.set(...size);
      dummy.updateMatrix();
      instances.setMatrixAt(index, dummy.matrix);
    });
    instances.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={mesh} args={[geometry, material, things.length]} frustumCulled={false} />;
}
