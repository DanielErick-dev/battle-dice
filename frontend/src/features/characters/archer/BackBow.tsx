"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import { Euler, Quaternion, Vector3, type Group, type Object3D } from "three";
import { PROP_HEIGHT, usePropMesh } from "../core/props";
import { readBone, unbindTurn } from "../core/bindTurn";
import { findBone } from "../core/bones";
import { approach } from "../shared/easing";
import type { BowShots } from "..";
import type { Acting } from "../core/acting";
import { bowShot } from "./bowShot";

/** The bow's length from tip to tip, in model units (Meshy figures stand 1.7). */
const BOW_LENGTH = 1.05;
/** Slung across the back: from the upper spine, a little behind it, slanting from shoulder to hip. */
const ON_BACK = { offset: new Vector3(0, -0.02, -0.15), turn: new Quaternion().setFromEuler(new Euler(0, 0, 0.65)) };
const HIDE_RATE = 8;

/** Folds away while she sits, or it would go through the throne, and while she shoots with it (see DrawnBow). */
export function BackBow({
  figure,
  seated,
  shots,
  acting,
}: {
  figure: Object3D;
  seated?: RefObject<boolean>;
  shots?: BowShots;
  acting?: RefObject<Acting | null>;
}) {
  const { geometry, material } = usePropMesh("elvenBow");
  const spine = useMemo(() => findBone(figure, "Spine2"), [figure]);
  const unbind = useMemo(() => (spine ? unbindTurn(figure, spine) : null), [figure, spine]);
  const scratch = useMemo(() => ({ turn: new Quaternion(), lift: new Vector3() }), []);
  const root = useRef<Group>(null);
  const shown = useRef(1);

  useFrame((_, delta) => {
    const node = root.current;
    if (!node || !spine || !unbind) return;
    const away = (seated?.current ?? false) || bowShot(shots, acting?.current ?? null) !== null;
    shown.current = approach(shown.current, away ? 0 : 1, HIDE_RATE, delta);
    node.visible = shown.current > 0.02;
    if (!node.visible) return;
    readBone(figure, spine, unbind, node.position, scratch.turn);
    node.position.add(scratch.lift.copy(ON_BACK.offset).applyQuaternion(scratch.turn));
    node.quaternion.copy(scratch.turn).multiply(ON_BACK.turn);
    node.scale.setScalar((BOW_LENGTH / PROP_HEIGHT) * shown.current);
  });

  if (!spine) return null;
  return (
    <group ref={root}>
      <mesh geometry={geometry} material={material} castShadow />
    </group>
  );
}
