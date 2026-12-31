"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type { Group, Material } from "three";
import { easeOutCubic, ramp } from "@/features/characters/shared/easing";
import { useDisposables } from "@/features/characters/shared/disposal";
import { useRefList } from "../kit/refs";
import type { Struck } from "../kit/struck";
import { beatAt, REWIND_SECONDS } from "./clockwork";
import { gear, pitchRadius } from "./gears";
import { SUNKEN } from "./layout";

const SIDES = [-1, 1] as const;
const DEEP = pitchRadius(SUNKEN.teeth, SUNKEN.tooth) * 1.2;

/** Great wheels that climb half out of the floor either side of him as time runs back, then turn with the clock. */
export function SunkenWheels({ metal, struck }: { metal: Material; struck: Struck }) {
  const wheel = useMemo(() => gear(SUNKEN.teeth, SUNKEN.tooth, 0.1, SUNKEN.spokes), []);
  useDisposables(wheel);
  const pair = useRef<Group>(null);
  const [wheels, bindWheel] = useRefList<Group>();

  useFrame(() => {
    const since = struck();
    const beat = beatAt(since);
    // Never hidden, only sunk: the metal is cut at the floor.
    if (pair.current)
      pair.current.position.y = -DEEP * (1 - easeOutCubic(ramp(since ?? 0, 0.15, REWIND_SECONDS - 0.15)));
    SIDES.forEach((side, index) => {
      wheels.current[index]?.rotation.set(0, 0, (side * beat * Math.PI * 2) / SUNKEN.teeth);
    });
  });

  return (
    <group ref={pair}>
      {SIDES.map((side, index) => (
        <group key={side} position={[side * SUNKEN.x, SUNKEN.y, SUNKEN.z]} rotation-y={-side * SUNKEN.turn}>
          <group ref={bindWheel(index)}>
            <mesh geometry={wheel} material={metal} />
          </group>
        </group>
      ))}
    </group>
  );
}
