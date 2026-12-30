"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import { Vector3, type Group, type Mesh, type Object3D } from "three";
import type { Acting } from "../core/acting";
import { findBone } from "../core/bones";
import { placeInWorld } from "../core/worldPlacement";

const COLORS = ["#dc143c", "#f5c542", "#f4f1ea"] as const;
/** Shares of her height: the ball's radius, how far over the wrist it sits, and how high it's thrown. */
const RADIUS = 0.022;
const PALM = 0.05;
const THROW = 0.27;
/** Each hand throws once in this long, as they bob in her gesture (four times over 52 frames). */
const PERIOD = 52 / 24 / 4;
/** From one hand's throw to the other hand's catch and throw; the last share of it is spent in the palm. */
const HOP = PERIOD * 1.5;
const FLIGHT_SHARE = 0.75;
const POP_SECONDS = 0.18;

/** Three balls thrown from hand to hand through her own gesture. */
export function JugglingBalls({
  figure,
  size,
  beats,
  acting,
}: {
  figure: Object3D;
  size: number;
  beats: { from: number; to: number };
  acting: RefObject<Acting | null>;
}) {
  const root = useRef<Group>(null);
  const balls = useRef<(Mesh | null)[]>([]);
  const hands = useMemo(() => [findBone(figure, "RightHand"), findBone(figure, "LeftHand")] as const, [figure]);
  const scratch = useMemo(() => ({ from: new Vector3(), to: new Vector3() }), []);

  useFrame(() => {
    const group = root.current;
    const now = acting.current;
    const t = now?.clip === "signature" ? now.seconds : -1;
    if (!group) return;
    group.visible = t >= beats.from && t < beats.to;
    if (!group.visible) return;
    const grown = Math.min(1, (t - beats.from) / POP_SECONDS, (beats.to - t) / POP_SECONDS);
    balls.current.forEach((ball, index) => {
      if (!ball) return;
      const hop = Math.max(0, (t - beats.from - index * PERIOD) / HOP);
      const way = Math.min(1, (hop % 1) / FLIGHT_SHARE);
      const [here, there] = [hands[Math.floor(hop) % 2], hands[(Math.floor(hop) + 1) % 2]];
      if (!here || !there) return;
      here.getWorldPosition(scratch.from).lerp(there.getWorldPosition(scratch.to), way);
      scratch.from.y += (PALM + THROW * 4 * way * (1 - way)) * size;
      placeInWorld(ball, group, scratch.from, RADIUS * size * Math.max(0.01, grown));
    });
  });

  return (
    <group ref={root} visible={false}>
      {COLORS.map((color, index) => (
        <mesh
          key={color}
          ref={(mesh) => {
            balls.current[index] = mesh;
          }}
          castShadow
        >
          <sphereGeometry args={[1, 20, 14]} />
          <meshStandardMaterial color={color} roughness={0.45} />
        </mesh>
      ))}
    </group>
  );
}
