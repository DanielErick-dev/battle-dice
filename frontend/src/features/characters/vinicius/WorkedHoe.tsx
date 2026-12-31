"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import { Matrix4, Quaternion, Vector3, type Group, type Object3D } from "three";
import type { Acting } from "../core/acting";
import { useBone } from "../core/bones";
import { Prop, usePropMesh } from "../core/props";
import { smoothstep } from "../shared/easing";
import { HOE_LENGTH, hoeTurn, PLANTED_TOP, STANDING } from "./HeldHoe";

/** From the wrist to the middle of the fist, along the hand (model units). */
const FIST = 0.075;
/** How much of the handle sticks out past the right hand. */
const BUTT = 0.07;
/** Seconds to come out of the ground into his hands, and to be stood back in it. */
const PASS = 0.38;
/** How deep the blade bites. */
const BITE = -0.03;
/** How far the handle may run on through his hands to reach the ground. */
const SLIDE = 0.1;
const RIGHT = new Vector3(1, 0, 0);

/** His hoe on the menu: stood beside him, but in both hands while he works the soil in his intro. */
export function WorkedHoe({
  figure,
  beats,
  acting,
}: {
  figure: Object3D;
  beats: { from: number; to: number };
  acting: RefObject<Acting | null>;
}) {
  const { geometry, material } = usePropMesh("viniciusHoe");
  const hoe = useRef<Group>(null);
  const right = useBone(figure, "RightHand");
  const left = useBone(figure, "LeftHand");
  const scratch = useMemo(
    () => ({
      butt: new Vector3(),
      grip: new Vector3(),
      along: new Vector3(),
      blade: new Vector3(),
      inverse: new Matrix4(),
      turn: new Quaternion(),
      hand: new Quaternion(),
    }),
    [],
  );

  useFrame(() => {
    const node = hoe.current;
    if (!node) return;
    node.position.copy(PLANTED_TOP);
    node.quaternion.copy(STANDING);
    const { clip, seconds } = acting.current ?? { clip: null, seconds: 0 };
    const share = clip === "intro" ? Math.min(1, (seconds - beats.from) / PASS, (beats.to - seconds) / PASS) : 0;
    if (share <= 0 || !right || !left) return;
    const { butt, grip, along, blade, inverse, turn, hand } = scratch;
    inverse.copy(figure.matrixWorld).invert();
    const unit = figure.getWorldScale(blade).x;
    const fist = (bone: Object3D, out: Vector3) => {
      along.set(0, 1, 0).applyQuaternion(bone.getWorldQuaternion(hand));
      return bone
        .getWorldPosition(out)
        .addScaledVector(along, FIST * unit)
        .applyMatrix4(inverse);
    };
    fist(right, butt);
    fist(left, grip);
    along.subVectors(grip, butt).normalize();
    butt.addScaledVector(along, -BUTT);
    // Coming down, the handle slides through his hands so the blade meets the ground: no deeper, and no shorter.
    const short = butt.y + along.y * HOE_LENGTH - BITE;
    if (along.y < -0.5) butt.addScaledVector(along, Math.min(short, SLIDE) / -along.y);
    blade.crossVectors(RIGHT, along).normalize();
    const held = smoothstep(share);
    node.position.lerp(butt, held);
    turn.copy(hoeTurn(along.negate(), blade));
    node.quaternion.slerp(turn, held);
  });

  return (
    <group ref={hoe}>
      <group position-x={-HOE_LENGTH / 2}>
        <Prop geometry={geometry} material={material} height={HOE_LENGTH} />
      </group>
    </group>
  );
}
