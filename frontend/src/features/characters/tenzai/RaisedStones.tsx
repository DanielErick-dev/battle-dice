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
/** Seconds between one stone tearing loose and the next, and how long each hangs in the air after the blow. */
const APART = 0.07;
const TEAR_SECONDS = 0.4;
const DROP_SECONDS = 0.22;
const SINK_SECONDS = 0.7;

/** Stones torn out of the ground round him: they climb as his hands climb, and slam back down at `release`. */
export function RaisedStones({ figure, release }: { figure: Object3D; release: number }) {
  const hand = useBone(figure, "RightHand");
  const root = useRef<Group>(null);
  const parts = useRef<(Group | null)[]>([]);
  const boulder = useFittedProp("tenzaiBoulder");
  const at = useMemo(() => new Vector3(), []);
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
    stones.forEach((stone, i) => {
      const part = parts.current[i];
      if (!part) return;
      const torn = easeOut(clamp01((t - i * APART) / TEAR_SECONDS));
      const drop = clamp01((t - release - (i % 3) * 0.03) / DROP_SECONDS);
      const sunk = clamp01((t - release - DROP_SECONDS - 0.25) / SINK_SECONDS);
      const bob = Math.sin(clock.elapsedTime * 3 + i * 2) * 0.04 * (1 - drop);
      const high = -stone.size + torn * (stone.size + lift.current * stone.hang) + bob;
      const turn = stone.turn + (1 - drop) * t * 0.15;
      part.visible = torn > 0 && sunk < 1;
      part.position.set(
        Math.cos(turn) * stone.out,
        high * (1 - drop * drop) + stone.size * 0.2 * drop - sunk * stone.size,
        Math.sin(turn) * stone.out,
      );
      part.rotation.set(t * 0.8 * (1 - drop) + i, i * 2 + t * 0.5 * (1 - drop), i);
      part.scale.setScalar(stone.size);
    });
  });
  return (
    <group ref={root}>
      <GroundMark kind="cracks" size={2.6} seconds={release + 1.3} />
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
      <DustPuff count={9} radius={1} seconds={1.1} />
      <DustPuff count={14} radius={1.1} seconds={1.2} delay={release + DROP_SECONDS} />
    </group>
  );
}
