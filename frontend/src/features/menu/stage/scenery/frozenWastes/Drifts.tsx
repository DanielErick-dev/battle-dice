"use client";

import { useMemo } from "react";
import { MeshStandardMaterial, SphereGeometry, type BufferGeometry } from "three";
import { noise } from "@/features/characters/shared/hash";
import { useDisposables } from "@/features/characters/shared/disposal";
import { joined } from "../kit/turned";
import { DRIFTS } from "./layout";

/** Snow drifted against the feet of the spears. */
export function Drifts() {
  const snow = useMemo(
    () => ({
      heaps: joined(DRIFTS.map(heap)),
      powder: new MeshStandardMaterial({
        color: "#8fb0cf",
        emissive: "#0c1c2c",
        roughness: 0.95,
      }),
    }),
    [],
  );
  useDisposables(snow);
  return <mesh geometry={snow.heaps} material={snow.powder} receiveShadow />;
}

/** A low mound, its outline and top uneven, steeper where the wind left it. */
function heap({ x, z, wide, high }: (typeof DRIFTS)[number], index: number): BufferGeometry {
  const mound = new SphereGeometry(1, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2);
  const at = mound.getAttribute("position");
  for (let corner = 0; corner < at.count; corner++) {
    const angle = Math.atan2(at.getZ(corner), at.getX(corner));
    const lumps = [2, 3, 5].reduce(
      (sum, waves, order) => sum + (Math.sin(angle * waves + noise(index * 5 + order) * 7) * 0.14) / (order + 1),
      1,
    );
    at.setXYZ(
      corner,
      at.getX(corner) * wide * lumps,
      at.getY(corner) ** 1.5 * high,
      at.getZ(corner) * wide * 0.7 * lumps,
    );
  }
  mound.computeVertexNormals();
  return mound.rotateY(index * 0.8).translate(x, -0.004, z);
}
