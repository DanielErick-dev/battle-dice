"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Matrix4, Quaternion, Vector3, type Group, type Object3D, type SkinnedMesh } from "three";
import { PROP_HEIGHT, usePropMesh, type PropId } from "../core/props";
import { findBone } from "../core/bones";

/** A crown worn on the head: which model, how big, and where it sits on the skull. */
interface CrownLook {
  prop: PropId;
  /** Its longest side (front to back), in model units (Meshy figures stand 1.7). */
  size: number;
  /** Where its middle sits from the top of the head, in the head's frame (+y up the head, +z ahead). */
  offset: [number, number, number];
}

const CROWNS = {
  // Seraphiel's white winged crown, its wings at the front.
  seraph: { prop: "seraphCrown", size: 0.21, offset: [0, -0.025, -0.005] },
  // His crown of black-red thorns once fallen: a slimmer band, sitting lower.
  fallen: { prop: "fallenCrown", size: 0.2, offset: [0, -0.035, -0.005] },
  // The Enchantress's rose on whoever she charms, tucked above the left ear.
  rose: { prop: "crimsonRose", size: 0.14, offset: [0.085, -0.05, -0.05] },
} as const satisfies Record<string, CrownLook>;
export type CrownId = keyof typeof CROWNS;

/** From the head bone to the top of the skull, in model units, on rigs without a HeadTop_End. */
const HEAD_TOP = new Vector3(0, 0.17, 0);

/** Only the head's turn away from bind pose is applied: Mixamo's head leans forward at rest, the crown must not. */
export function HeadCrown({ figure, crown }: { figure: Object3D; crown: CrownId }) {
  const look: CrownLook = CROWNS[crown];
  const { geometry, material } = usePropMesh(look.prop);
  const bones = useMemo(() => {
    const head = findBone(figure, "Head");
    // Some rigs end at the head: its top is then taken a head's height above it.
    const top = findBone(figure, "HeadTop_End");
    if (!head) return null;
    // The head's bind orientation, from the skin that binds it.
    const unbind = new Quaternion();
    figure.traverse((node) => {
      const skin = node as SkinnedMesh;
      const index = skin.isSkinnedMesh ? skin.skeleton.bones.indexOf(head as never) : -1;
      const inverse = index < 0 ? undefined : skin.skeleton.boneInverses[index];
      if (!inverse) return;
      const bind = inverse.clone().invert();
      bind.decompose(new Vector3(), unbind, new Vector3());
      unbind.invert();
    });
    return { head, top, unbind };
  }, [figure]);

  const root = useRef<Group>(null);
  const scratch = useMemo(
    () => ({ matrix: new Matrix4(), turn: new Quaternion(), place: new Vector3(), lift: new Vector3() }),
    [],
  );
  const offset = useMemo(() => new Vector3(...look.offset), [look.offset]);

  useFrame(() => {
    if (!root.current || !bones) return;
    const { matrix, turn, place, lift } = scratch;
    matrix.copy(figure.matrixWorld).invert().multiply(bones.head.matrixWorld);
    matrix.decompose(place, turn, lift);
    turn.multiply(bones.unbind);
    root.current.quaternion.copy(turn);
    if (bones.top) root.current.position.copy(figure.worldToLocal(bones.top.getWorldPosition(place)));
    else root.current.position.copy(figure.worldToLocal(bones.head.getWorldPosition(place))).add(HEAD_TOP);
    root.current.position.add(lift.copy(offset).applyQuaternion(turn));
  });

  if (!bones) return null;
  return (
    <group ref={root}>
      <mesh geometry={geometry} material={material} scale={look.size / PROP_HEIGHT} />
    </group>
  );
}
