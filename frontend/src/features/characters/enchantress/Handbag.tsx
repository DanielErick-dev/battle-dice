"use client";

import { createPortal, useFrame } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import { Quaternion, Vector3, type Group, type Object3D } from "three";
import { findBone } from "../core/bones";
import { PROP_HEIGHT, usePropMesh } from "../core/props";

/** The joints her closed fingers curl round: their middle is where the handle runs. */
const CURL = ["RightHandIndex1", "RightHandIndex2", "RightHandRing1", "RightHandRing2"] as const;
const GROW_RATE = 8;
const FADE_RATE = 5;
/** Its longest side, in model units (Meshy figures stand 1.7). */
const BAG_SIZE = 0.42;

/** Her handbag held in her right hand through the intro walk; hangs straight down whatever the hand does. */
export function Handbag({ figure, active }: { figure: Object3D; active: RefObject<boolean> }) {
  const hand = useMemo(() => findBone(figure, "RightHand"), [figure]);
  return hand ? createPortal(<Hung figure={figure} hand={hand} active={active} />, hand) : null;
}

function Hung({ figure, hand, active }: { figure: Object3D; hand: Object3D; active: RefObject<boolean> }) {
  const bag = usePropMesh("enchantressHandbag");
  const group = useRef<Group>(null);
  const curl = useMemo(() => CURL.flatMap((name) => findBone(figure, name) ?? []), [figure]);
  const strength = useRef(0);
  const scratch = useMemo(
    () => ({
      bone: new Quaternion(),
      figure: new Quaternion(),
      boneScale: new Vector3(),
      figureScale: new Vector3(),
      joint: new Vector3(),
    }),
    [],
  );

  useFrame((state, delta) => {
    const node = group.current;
    if (!node) return;
    const target = active.current ? 1 : 0;
    const rate = target > strength.current ? GROW_RATE : FADE_RATE;
    strength.current += (target - strength.current) * (1 - Math.exp(-rate * delta));
    node.visible = strength.current > 0.01;
    if (!node.visible) return;
    hand.getWorldQuaternion(scratch.bone);
    figure.getWorldQuaternion(scratch.figure);
    hand.getWorldScale(scratch.boneScale);
    figure.getWorldScale(scratch.figureScale);
    const unscale = scratch.figureScale.x / scratch.boneScale.x;
    node.position.set(0, 0, 0);
    for (const joint of curl) node.position.addScaledVector(joint.getWorldPosition(scratch.joint), 1 / curl.length);
    hand.worldToLocal(node.position);
    // Upright in the figure's frame, with a little sway from her step.
    node.quaternion.copy(scratch.bone.invert()).multiply(scratch.figure);
    node.rotateZ(Math.sin(state.clock.elapsedTime * 5.2) * 0.08);
    node.scale.setScalar(strength.current * unscale);
  });

  return (
    <group ref={group} visible={false}>
      {/* Hung by its handle (the top of the model) from her grip, its front turned out to her right. */}
      <mesh
        geometry={bag.geometry}
        material={bag.material}
        scale={BAG_SIZE / PROP_HEIGHT}
        position-y={-BAG_SIZE * 0.46}
        rotation-y={-Math.PI / 2}
      />
    </group>
  );
}
