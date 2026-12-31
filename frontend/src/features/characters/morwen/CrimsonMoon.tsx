"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type { Group, MeshBasicMaterial } from "three";
import { uniform } from "@/features/shared/three/uniform";
import { useAge } from "@/features/shared/three/useAge";
import { AdditiveMaterial } from "../shared/additive";
import { useDisposable } from "../shared/disposal";
import { easeOutCubic, ramp } from "../shared/easing";
import { useSoftDisc } from "../shared/softDisc";
import { BEAST_MS } from "./beastTiming";
import { moonStone } from "./moonStone";

const RISE = BEAST_MS.moon / 1000;
/** In effect units (a figure stands 1.9): huge as it rises behind her, then a small one watching over her head. */
const RISING = { size: 1.5, y: 2.1, behind: -1.5 };
const RESTING = { size: 0.3, y: 2.75, behind: 0 };

/** Her Crimson Moon: rises behind her as the card is played, then a small one keeps watch while nothing can touch her. */
export function CrimsonMoon() {
  const root = useRef<Group>(null);
  const halo = useRef<MeshBasicMaterial>(null);
  const pool = useRef<MeshBasicMaterial>(null);
  const age = useAge();
  const disc = useSoftDisc();
  const stone = useDisposable(useMemo(() => moonStone(), []));
  useFrame(({ clock, camera }) => {
    const node = root.current;
    if (!node) return;
    const t = age(clock.elapsedTime);
    const up = easeOutCubic(ramp(t, 0, RISE * 0.55));
    const settle = easeOutCubic(ramp(t, RISE * 0.7, RISE * 0.45));
    const blend = (rising: number, resting: number) => rising + (resting - rising) * settle;
    // Behind her as the camera sees it, whichever way that is.
    const away = Math.atan2(
      camera.position.x - node.parent!.matrixWorld.elements[12]!,
      camera.position.z - node.parent!.matrixWorld.elements[14]!,
    );
    const behind = blend(RISING.behind, RESTING.behind);
    node.position.set(
      Math.sin(away) * behind,
      blend(RISING.y * up - 1.6 * (1 - up), RESTING.y) + Math.sin(t * 1.3) * 0.04,
      Math.cos(away) * behind,
    );
    node.scale.setScalar(blend(RISING.size, RESTING.size) * (0.4 + 0.6 * up));
    node.quaternion.copy(camera.quaternion);
    const pulse = 0.85 + 0.15 * Math.sin(t * 2.1);
    uniform(stone, "uPower").value = pulse * blend(1.15, 1);
    if (halo.current) halo.current.opacity = 0.5 * pulse * up;
    if (pool.current) pool.current.opacity = (0.3 + 0.35 * (1 - settle)) * pulse * up;
  });
  return (
    <>
      <group ref={root}>
        <mesh material={stone}>
          <sphereGeometry args={[1, 40, 28]} />
        </mesh>
        <mesh position-z={-0.4} renderOrder={1}>
          <planeGeometry args={[4.6, 4.6]} />
          <AdditiveMaterial ref={halo} map={disc} color="#ff1c10" opacity={0} />
        </mesh>
      </group>
      <mesh rotation-x={-Math.PI / 2} position-y={0.04} renderOrder={1}>
        <planeGeometry args={[4, 4]} />
        <AdditiveMaterial ref={pool} map={disc} color="#ff1c10" opacity={0} />
      </mesh>
    </>
  );
}
