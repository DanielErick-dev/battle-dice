"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { MeshStandardMaterial, type Group, type Mesh, type Object3D } from "three";
import { useDisposables } from "@/features/characters/shared/disposal";
import { LEVIATHAN_HEAD_TURN, swim, useLeviathans } from "./matchAssets";

/** Where it is at time `t`, `ahead` a little further along its way than then. */
export type DragonWay = (t: number, ahead: number) => readonly [x: number, y: number, z: number];

const STEP = 0.05;

/** A long dragon winding along its `way` (stage units), bent to lie along it. */
export function Dragon({
  length,
  curl,
  way,
  skin,
  onSkin,
}: {
  length: number;
  /** How far every joint bends its way round. */
  curl: number;
  way: DragonWay;
  /** Makes its own skin out of the model's; must be constant. */
  skin: (scales: MeshStandardMaterial) => MeshStandardMaterial;
  /** Called every frame with that skin. */
  onSkin?: (skin: MeshStandardMaterial) => void;
}) {
  const [rig] = useLeviathans(1, length, false);
  const body = useRef<Group>(null);
  const scales = useMemo(() => skin(rig ? scalesOf(rig.object) : new MeshStandardMaterial()), [rig, skin]);
  useDisposables(scales);
  useEffect(() => {
    rig?.object.traverse((node) => {
      if ((node as Mesh).isMesh) (node as Mesh).material = scales;
    });
  }, [rig, scales]);

  useFrame(({ clock }) => {
    if (!body.current || !rig) return;
    const t = clock.elapsedTime;
    const [x, y, z] = way(t, 0);
    const [aheadX, aheadY, aheadZ] = way(t, STEP);
    const [dx, dy, dz] = [aheadX - x, aheadY - y, aheadZ - z];
    body.current.position.set(x, y, z);
    // Its head leads along +x.
    body.current.rotation.set(0, Math.atan2(-dz, dx), Math.atan2(dy, Math.hypot(dx, dz)), "YZX");
    swim(rig, t, 1, curl);
    onSkin?.(scales);
  });

  return <group ref={body}>{rig && <primitive object={rig.object} rotation-y={LEVIATHAN_HEAD_TURN} />}</group>;
}

function scalesOf(dragon: Object3D): MeshStandardMaterial {
  let found: MeshStandardMaterial | undefined;
  dragon.traverse((node) => {
    if ((node as Mesh).isMesh) found ??= (node as Mesh).material as MeshStandardMaterial;
  });
  return found ?? new MeshStandardMaterial();
}
