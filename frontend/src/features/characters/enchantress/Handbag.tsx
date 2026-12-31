"use client";

import { createPortal, useFrame } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import { Color, Quaternion, Vector3, type Group, type Object3D } from "three";
import { findBone } from "../core/bones";
import { useConjured } from "../core/conjured";
import { PROP_HEIGHT, usePropMesh } from "../core/props";

const GROW_RATE = 8;
const FADE_RATE = 5;
/** Its longest side, in model units (Meshy figures stand 1.7). */
const BAG_SIZE = 0.42;
/** How far down her forearm the handle rests, and how much of the handle is hidden round the arm. */
const CROOK = 0.3;
const UNDER = 0.045;
/** Turned towards her, so her arm goes through the handle and not beside it. */
const TURNED = -0.85;
/** What it forms out of, and burns away into: rose light. */
const EMBER = new Color("#ff3d6e").multiplyScalar(3);

/** Her handbag in the crook of her left arm through the intro; hangs straight down whatever the arm does. */
export function Handbag({ figure, active }: { figure: Object3D; active: RefObject<boolean> }) {
  const forearm = useMemo(() => findBone(figure, "LeftForeArm"), [figure]);
  const hand = useMemo(() => findBone(figure, "LeftHand"), [figure]);
  if (!forearm || !hand) return null;
  return createPortal(<Hung figure={figure} forearm={forearm} hand={hand} active={active} />, forearm);
}

function Hung({
  figure,
  forearm,
  hand,
  active,
}: {
  figure: Object3D;
  forearm: Object3D;
  hand: Object3D;
  active: RefObject<boolean>;
}) {
  const bag = usePropMesh("enchantressHandbag");
  const group = useRef<Group>(null);
  const { material, form } = useConjured(bag.material, EMBER, PROP_HEIGHT);
  const strength = useRef(0);
  const scratch = useMemo(
    () => ({
      bone: new Quaternion(),
      figure: new Quaternion(),
      boneScale: new Vector3(),
      figureScale: new Vector3(),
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
    forearm.getWorldQuaternion(scratch.bone);
    figure.getWorldQuaternion(scratch.figure);
    forearm.getWorldScale(scratch.boneScale);
    figure.getWorldScale(scratch.figureScale);
    const unscale = scratch.figureScale.x / scratch.boneScale.x;
    // The hand joint sits at the forearm's far end, in the forearm's own frame.
    node.position.copy(hand.position).multiplyScalar(CROOK);
    // Upright in the figure's frame, with a little sway from her step.
    node.quaternion.copy(scratch.bone.invert()).multiply(scratch.figure);
    node.rotateZ(Math.sin(state.clock.elapsedTime * 5.2) * 0.08);
    node.scale.setScalar(unscale);
    form(strength.current);
  });

  return (
    <group ref={group} visible={false}>
      {/* Hung by its handle (the top of the model) from the crook of her arm, half its front to whoever watches. */}
      <mesh
        geometry={bag.geometry}
        material={material}
        scale={BAG_SIZE / PROP_HEIGHT}
        position-y={-BAG_SIZE * 0.46 + UNDER}
        rotation-y={TURNED}
      />
    </group>
  );
}
