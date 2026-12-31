"use client";

import { Sparkles } from "@/features/shared/three/Sparkles";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import { Color, Vector3, type Group, type Object3D } from "three";
import type { Acting } from "../core/acting";
import { findBone } from "../core/bones";
import { placeInWorld } from "../core/worldPlacement";
import { ADDITIVE } from "../shared/additive";
import { Breath, type Blown, type BreathLook } from "../shared/Breath";
import { useSoftDisc } from "../shared/softDisc";

/** Beats of the snow in her own gesture, in its seconds: it gathers in her hands, and she blows it away. */
export interface SnowBreathBeats {
  gatherSeconds: number;
  blownSeconds: number;
}

const GATHER_SECONDS = 0.9;
/** How far over her cupped hands it floats, as a share of her height. */
const OVER = 0.03;
const UP = new Vector3(0, 1, 0);
const SNOW: BreathLook = {
  color: new Color("#dff6ff").multiplyScalar(1.3),
  count: 160,
  life: 1.7,
  spread: 0.55,
  reach: 0.8,
  wide: 0.2,
  rise: -0.16,
  size: 0.018,
};

/** The snow of her own gesture: gathered over her cupped hands, then blown at whoever watches. */
export function SnowBreath({
  figure,
  size,
  beats,
  acting,
}: {
  figure: Object3D;
  size: number;
  beats: SnowBreathBeats;
  acting: RefObject<Acting | null>;
}) {
  const root = useRef<Group>(null);
  const ball = useRef<Group>(null);
  const blown = useRef<Blown | null>(null);
  const disc = useSoftDisc();
  const hands = useMemo(
    () => [findBone(figure, "RightHandMiddle1"), findBone(figure, "LeftHandMiddle1")] as const,
    [figure],
  );
  const scratch = useMemo(() => ({ at: new Vector3(), other: new Vector3(), from: new Vector3() }), []);

  useFrame(() => {
    const [group, node] = [root.current, ball.current];
    const [right, left] = hands;
    const now = acting.current;
    const t = now?.clip === "signature" ? now.seconds : -1;
    if (!group || !node || !right || !left) return;
    group.visible = t >= beats.gatherSeconds;
    node.visible = t < beats.blownSeconds + 0.25;
    if (!group.visible) {
      blown.current = null;
      return;
    }
    const { at, other, from } = scratch;
    right.getWorldPosition(at).lerp(left.getWorldPosition(other), 0.5);
    at.addScaledVector(UP, OVER * size);
    const grown = Math.min(1, (t - beats.gatherSeconds) / GATHER_SECONDS);
    const leaving = Math.min(1, Math.max(0, (t - beats.blownSeconds) / 0.25));
    placeInWorld(node, group, at, size * Math.max(0.01, grown * (1 - leaving)));
    if (t < beats.blownSeconds) {
      blown.current = null;
      return;
    }
    if (!blown.current) from.copy(at);
    blown.current ??= { from, way: figure.getWorldDirection(new Vector3()), seconds: 0, size };
    blown.current.seconds = t - beats.blownSeconds;
  });

  return (
    <group ref={root} visible={false}>
      <group ref={ball}>
        <sprite scale={0.12}>
          <spriteMaterial {...ADDITIVE} map={disc} color="#9fe6ff" opacity={0.45} />
        </sprite>
        <Sparkles count={36} scale={[0.09, 0.07, 0.09]} size={1.6} speed={0.9} noise={0.05} color="#f2fbff" />
      </group>
      <Breath look={SNOW} blown={blown} />
    </group>
  );
}
