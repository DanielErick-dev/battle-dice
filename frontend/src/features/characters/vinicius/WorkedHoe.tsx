"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import { Matrix4, Quaternion, Vector3, type Group, type Object3D } from "three";
import type { Acting } from "../core/acting";
import { useMitten } from "../core/mitten";
import { Prop, usePropMesh } from "../core/props";
import { smoothstep } from "../shared/easing";
import { HOE_LENGTH, hoeTurn, PLANTED_TOP, STANDING } from "./HeldHoe";

/** Where the handle crosses his hands: across the palm, by the roots of his fingers (in the hand's lengths, see Mitten). */
const ACROSS = [-0.1, 0.28] as const;
/** How tightly they close on it. */
const GRASP = 0.8;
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
  const right = useMitten(figure, "Right");
  const left = useMitten(figure, "Left");
  const scratch = useMemo(
    () => ({
      butt: new Vector3(),
      grip: new Vector3(),
      along: new Vector3(),
      blade: new Vector3(),
      inverse: new Matrix4(),
      turn: new Quaternion(),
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
    const { butt, grip, along, blade, inverse, turn } = scratch;
    const held = smoothstep(share);
    inverse.copy(figure.matrixWorld).invert();
    right.palmAt(butt, ...ACROSS).applyMatrix4(inverse);
    left.palmAt(grip, ...ACROSS).applyMatrix4(inverse);
    right.close(GRASP * held);
    left.close(GRASP * held);
    along.subVectors(grip, butt).normalize();
    butt.addScaledVector(along, -BUTT);
    // Coming down, the handle slides through his hands so the blade meets the ground: no deeper, and no shorter.
    const short = butt.y + along.y * HOE_LENGTH - BITE;
    if (along.y < -0.5) butt.addScaledVector(along, Math.min(short, SLIDE) / -along.y);
    blade.crossVectors(RIGHT, along).normalize();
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
