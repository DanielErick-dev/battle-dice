"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import { Color, Vector3, type Group, type Object3D } from "three";
import type { Acting } from "../core/acting";
import { findBone } from "../core/bones";
import { placeInWorld } from "../core/worldPlacement";
import { ADDITIVE } from "../shared/additive";
import { Breath, type Blown, type BreathLook } from "../shared/Breath";
import { useSoftDisc } from "../shared/softDisc";
import { FlameCard } from "./FlameCard";

/** Beats of the flame on his fingertip, in his gesture's seconds: it lights, and he blows it at whoever watches. */
export interface FingerFlameBeats {
  litSeconds: number;
  blownSeconds: number;
}

const LIGHT_SECONDS = 0.2;
/** Shares of his height: from the last joint to the fingertip, and how wide the flame is. */
const TIP = 0.012;
const WIDTH = 0.045;
/** How much bigger it flares as he draws breath. */
const SWELL = 1.7;
const FIRE: BreathLook = {
  color: new Color("#ff7a24").multiplyScalar(1.7),
  count: 90,
  life: 0.75,
  spread: 0.35,
  reach: 0.75,
  wide: 0.13,
  rise: 0.12,
  size: 0.05,
};

/** The flame of his own gesture: it burns on his forefinger and leaves as a tongue of fire when he blows on it. */
export function FingerFlame({
  figure,
  size,
  beats,
  acting,
}: {
  figure: Object3D;
  size: number;
  beats: FingerFlameBeats;
  acting: RefObject<Acting | null>;
}) {
  const root = useRef<Group>(null);
  const flame = useRef<Group>(null);
  const blown = useRef<Blown | null>(null);
  const disc = useSoftDisc();
  const [last, before] = useMemo(
    () => [findBone(figure, "RightHandIndex3"), findBone(figure, "RightHandIndex2")] as const,
    [figure],
  );
  const scratch = useMemo(() => ({ tip: new Vector3(), way: new Vector3(), from: new Vector3() }), []);

  useFrame(() => {
    const [group, node] = [root.current, flame.current];
    const now = acting.current;
    const t = now?.clip === "signature" ? now.seconds : -1;
    if (!group || !node || !last || !before) return;
    const burning = t >= beats.litSeconds && t < beats.blownSeconds + 0.12;
    group.visible = t >= beats.litSeconds;
    node.visible = burning;
    if (!group.visible) {
      blown.current = null;
      return;
    }
    const { tip, way, from } = scratch;
    last.getWorldPosition(tip);
    way.subVectors(tip, before.getWorldPosition(way)).normalize();
    tip.addScaledVector(way, TIP * size);
    if (burning) {
      const lit = Math.min(1, (t - beats.litSeconds) / LIGHT_SECONDS);
      const drawn = Math.min(1, Math.max(0, 1 - (beats.blownSeconds - t) / 0.4));
      placeInWorld(node, group, tip, size * lit * (1 + (SWELL - 1) * drawn));
    }
    if (t < beats.blownSeconds) {
      blown.current = null;
      return;
    }
    if (!blown.current) from.copy(tip);
    blown.current ??= { from, way: figure.getWorldDirection(new Vector3()), seconds: 0, size };
    blown.current.seconds = t - beats.blownSeconds;
  });

  return (
    <group ref={root} visible={false}>
      <group ref={flame}>
        <sprite scale={WIDTH * 4} position-y={WIDTH * 0.5}>
          <spriteMaterial {...ADDITIVE} map={disc} color="#ff6a1a" opacity={0.5} />
        </sprite>
        <FlameCard width={WIDTH} glow={1.6} seed={5} />
      </group>
      <Breath look={FIRE} blown={blown} />
    </group>
  );
}
