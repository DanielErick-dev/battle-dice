"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type ReactNode, type RefObject } from "react";
import { Matrix4, Vector3, type Group, type Object3D } from "three";
import { useFist } from "../core/fist";
import { handUnit, InHand } from "../core/inHand";
import { Prop } from "../core/props";
import { useGilded } from "./gilded";

/** The sword's length, and the share above its middle where the fist closes (measured: guard at 0.15, pommel at 0.4). */
export const SWORD_LENGTH = 0.9;
const SWORD_GRIP = 0.31;
/** The Meshy blade leans ~10° off its vertical (point at -y); turned back straight. */
export const SWORD_LEAN = 0.175;
/** How far the blade leans from the thumb's side towards the fingers, as a real grip does (TILT in themis.py). */
const SWORD_TILT = 0.6;

/** Parented to the right hand bone so it follows her fist; hidden while `away` (planted in her intro). */
export function JusticeSword({ figure, away }: { figure: Object3D; away?: RefObject<boolean> }) {
  const { geometry, material } = useGilded("justiceSword");
  return (
    <InHand figure={figure} bone="RightHand">
      {(hand) => (
        <SwordGrip figure={figure} hand={hand} away={away}>
          <Prop geometry={geometry} material={material} height={SWORD_LENGTH} />
        </SwordGrip>
      )}
    </InHand>
  );
}

/** The blade's middle in the hand bone's frame, so a sword flying back to her hand can aim for it. */
export function SwordGrip({
  figure,
  hand,
  away,
  children,
}: {
  figure: Object3D;
  hand: Object3D;
  away?: RefObject<boolean>;
  children: ReactNode;
}) {
  const group = useRef<Group>(null);
  const readFist = useFist(figure);
  const scratch = useMemo(
    () => ({ hand: new Vector3(), figure: new Vector3(), across: new Vector3(), basis: new Matrix4() }),
    [],
  );

  useFrame(() => {
    const node = group.current;
    if (!node) return;
    node.visible = !away?.current;
    node.scale.setScalar(handUnit(hand, figure, scratch));
    const fist = readFist();
    if (!fist) return;
    node.position.copy(fist.grip);
    // The hilt up the group's y, the point the other way; the flat of the blade faces the palm.
    const hilt = fist.thumb.multiplyScalar(-Math.cos(SWORD_TILT)).addScaledVector(fist.fingers, -Math.sin(SWORD_TILT));
    scratch.across.crossVectors(hilt, fist.palm);
    node.quaternion.setFromRotationMatrix(scratch.basis.makeBasis(scratch.across, hilt, fist.palm));
  });

  return (
    <group ref={group}>
      <group position-y={-SWORD_LENGTH * SWORD_GRIP} rotation-z={SWORD_LEAN}>
        {children}
      </group>
    </group>
  );
}
