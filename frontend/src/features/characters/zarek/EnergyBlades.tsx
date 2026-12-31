"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import type { Group, Object3D } from "three";
import { InHand } from "../core/inHand";
import { uniform } from "@/features/shared/three/uniform";
import { useDisposable, useDisposables } from "../shared/disposal";
import { growOrFade } from "../shared/easing";
import { useGlowColor } from "../shared/glowColor";
import { bladeMaterials, bladeShape } from "./voidBlade";

/** Where the blade starts past the wrist, in model units (Meshy figures stand 1.7). */
const BLADE_OFFSET = 0.09;
/** How quickly the blades grow out of the hands, and the slower fade once they're let go. */
const GROW_RATE = 7;
const FADE_RATE = 2;
const HANDS = ["RightHand", "LeftHand"] as const;

/** Meshy animates only the skeleton, so the swords modelled on the hips stay there; these stand in for them. */
export function EnergyBlades({
  figure,
  color,
  active,
}: {
  figure: Object3D;
  color: string;
  active: RefObject<boolean>;
}) {
  const strength = useRef(0);
  useFrame((_, delta) => {
    strength.current = growOrFade(strength.current, active.current, GROW_RATE, FADE_RATE, delta);
  });

  return HANDS.map((bone, index) => (
    <InHand key={bone} figure={figure} bone={bone}>
      {() => <Blade color={color} strength={strength} seed={index * 1.7} />}
    </InHand>
  ));
}

/** A flat blade of void drawn to a point, black in the middle and burning at its edges, inside a soft light. */
function Blade({ color, strength, seed }: { color: string; strength: RefObject<number>; seed: number }) {
  const group = useRef<Group>(null);
  const tint = useGlowColor(color, 1.6);
  const { core, halo } = useMemo(() => bladeMaterials(tint), [tint]);
  const shapes = useMemo(() => ({ core: bladeShape(0.034, 0.3), halo: bladeShape(0.1, 0.75) }), []);
  useDisposable(core);
  useDisposable(halo);
  useDisposables(shapes);

  useFrame((state) => {
    const node = group.current;
    if (!node) return;
    const amount = strength.current;
    node.visible = amount > 0.01;
    // Drawn out of the hand: it grows along its length, never as a tiny blade.
    node.scale.set(0.5 + 0.5 * amount, amount, 0.5 + 0.5 * amount);
    uniform(core, "uTime").value = state.clock.elapsedTime + seed * 3;
    uniform(core, "uStrength").value = amount;
  });

  return (
    <group ref={group} position-y={BLADE_OFFSET} visible={false}>
      <mesh geometry={shapes.core} material={core} />
      <mesh geometry={shapes.halo} material={halo} />
    </group>
  );
}
