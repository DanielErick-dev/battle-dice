"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Vector3, type Group, type Object3D } from "three";
import { useAge } from "@/features/shared/three/useAge";
import { useBone } from "../core/bones";
import { useFittedProp } from "../core/props";
import { jitter } from "../shared/hash";
import { clamp01, easeOut } from "./palette";
import { DustPuff } from "./DustPuff";
import { GroundMark } from "./GroundMark";

const STONES = 7;
/** Seconds into the clip his foot comes down, between one stone tearing loose and the next, and for each to climb. */
const STOMP = 0.52;
const APART = 0.05;
const TEAR_SECONDS = 0.45;
/** How long a stone driven off by his fists flies, how fast, and how much of its way to the side it keeps. */
const FLIGHT_SECONDS = 0.6;
const FLIGHT_SPEED = 8;
const SPREAD = 0.45;

/** Stones his stamp tears out of the ground: they climb as his hands climb, and his fists send them off at `release`. */
export function RaisedStones({ figure, release }: { figure: Object3D; release: number }) {
  const hand = useBone(figure, "RightHand");
  const root = useRef<Group>(null);
  const parts = useRef<(Group | null)[]>([]);
  const boulder = useFittedProp("tenzaiBoulder");
  const at = useMemo(() => new Vector3(), []);
  const way = useRef<{ x: number; z: number } | null>(null);
  const lift = useRef(0.6);
  const age = useAge();
  const stones = useMemo(
    () =>
      Array.from({ length: STONES }, (_, i) => ({
        // None starts in front of him: +z is the way he faces.
        turn: Math.PI * (0.78 + (i / (STONES - 1)) * 1.44) + jitter(i, 1) * 0.2,
        out: 0.85 + jitter(i, 2) * 0.55,
        size: 0.16 + jitter(i, 3) * 0.2,
        hang: 0.55 + jitter(i, 4) * 0.7,
      })),
    [],
  );
  useFrame(({ clock }) => {
    if (!root.current) return;
    const t = age(clock.elapsedTime);
    if (hand && t < release) {
      root.current.worldToLocal(hand.getWorldPosition(at));
      lift.current += (Math.max(0.35, at.y) - lift.current) * 0.15;
    }
    if (t >= release && !way.current) {
      root.current.worldToLocal(figure.localToWorld(at.set(0, 0, 1)));
      const length = Math.hypot(at.x, at.z) || 1;
      way.current = { x: at.x / length, z: at.z / length };
    }
    stones.forEach((stone, i) => {
      const part = parts.current[i];
      if (!part) return;
      const torn = easeOut(clamp01((t - STOMP - i * APART) / TEAR_SECONDS));
      const flown = Math.max(0, t - release - (i % 4) * 0.035);
      const bob = Math.sin(clock.elapsedTime * 3 + i * 2) * 0.04;
      const high = -stone.size + torn * (stone.size + lift.current * stone.hang) + bob;
      const turn = stone.turn + Math.min(t, release) * 0.15;
      const reach = flown * FLIGHT_SPEED;
      const side = 1 - (1 - SPREAD) * clamp01(flown / 0.25);
      part.visible = torn > 0 && flown < FLIGHT_SECONDS;
      part.position.set(
        Math.cos(turn) * stone.out * side + (way.current?.x ?? 0) * reach,
        Math.max(stone.size * 0.3, high + flown * 0.8 - 3.2 * flown * flown),
        Math.sin(turn) * stone.out * side + (way.current?.z ?? 0) * reach,
      );
      part.rotation.set(t * 0.8 + flown * 9 + i, i * 2 + t * 0.5, i);
      part.scale.setScalar(stone.size * (1 - clamp01(flown / FLIGHT_SECONDS - 0.7) * 2));
    });
  });
  return (
    <group ref={root}>
      <GroundMark kind="cracks" size={2.6} seconds={release + 0.6} delay={STOMP} />
      {stones.map((stone, i) => (
        <group
          key={stone.turn}
          ref={(group) => {
            parts.current[i] = group;
          }}
          visible={false}
        >
          <mesh geometry={boulder.geometry} material={boulder.material} castShadow />
        </group>
      ))}
      <DustPuff count={9} radius={1} seconds={1.1} delay={STOMP} />
      <DustPuff count={8} radius={0.8} seconds={0.9} delay={release} />
    </group>
  );
}
