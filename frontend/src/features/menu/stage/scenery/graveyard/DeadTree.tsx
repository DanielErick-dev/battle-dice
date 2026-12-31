"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Vector3, type BufferGeometry, type Group } from "three";
import { useCanvasTexture } from "@/features/shared/three/canvasTexture";
import { useDisposables } from "@/features/characters/shared/disposal";
import { ABOVE_FLOOR, taperedTube } from "../kit/geometry";
import { wave } from "../kit/motion";
import type { Struck } from "../kit/struck";
import { joined } from "../kit/turned";
import { useWorn } from "../kit/worn";
import { LIMBS, MOON, TREE } from "./layout";
import { MOONFACE } from "./textures";
import { callAt } from "./waking";

/** How far it strains up and over towards him while the dead are called. */
const REACH = { stretch: 0.045, lean: 0.05 };

const WOOD = {
  bark: {
    color: "#4a3b30",
    roughness: 0.95,
    clippingPlanes: ABOVE_FLOOR,
    wear: { grime: "#2f3a26", covered: 0.4, patch: 0.14, grain: 0.03, depth: 0.7, mirrors: 0.12 },
  },
};

/** A dead tree black against the moon; it creaks in the wind, and strains upwards with his arms. */
export function DeadTree({ struck }: { struck: Struck }) {
  const moon = useCanvasTexture(MOONFACE);
  const limbs = useMemo(
    () => joined(LIMBS.map(({ points, radius }) => gnarled(taperedTube(points, radius, 0.95, 48, 14)))),
    [],
  );
  useDisposables(limbs);
  const { bark } = useWorn(WOOD);
  const trunk = useRef<Group>(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const call = callAt(struck());
    trunk.current?.scale.set(1, 1 + REACH.stretch * call, 1);
    trunk.current?.rotation.set(
      0,
      0,
      wave(t, 0.008, 0.7) + wave(t, 0.004, 1.9, 1) - REACH.lean * call + wave(t, 0.006, 21) * call,
    );
  });

  return (
    <>
      <mesh position={[MOON.x, MOON.y, MOON.z]} renderOrder={-2}>
        <planeGeometry args={[(MOON.radius * 2) / 0.6, (MOON.radius * 2) / 0.6]} />
        <meshBasicMaterial map={moon} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <group ref={trunk} position={[TREE.x, 0, TREE.z]}>
        <mesh geometry={limbs} material={bark} />
      </group>
    </>
  );
}

/** Ridges twisting up the limb, and knots in it: no tree is a pipe. */
function gnarled(limb: BufferGeometry): BufferGeometry {
  const [position, normal] = [limb.getAttribute("position"), limb.getAttribute("normal")];
  const [at, away] = [new Vector3(), new Vector3()];
  for (let index = 0; index < position.count; index++) {
    at.fromBufferAttribute(position, index);
    away.fromBufferAttribute(normal, index);
    const round = Math.atan2(away.z, away.x);
    const ridge = Math.sin(round * 4 + at.y * 7) * 0.5 + Math.sin(round * 7 - at.y * 5) * 0.3;
    const knot = Math.max(0, Math.sin(at.y * 11 + at.x * 7)) ** 6;
    at.addScaledVector(away, (ridge * 0.008 + knot * 0.012) * Math.min(1, 1.6 - at.y * 0.55));
    position.setXYZ(index, at.x, at.y, at.z);
  }
  limb.computeVertexNormals();
  return limb;
}
