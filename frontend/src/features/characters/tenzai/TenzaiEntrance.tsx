"use client";

import { useFrame } from "@react-three/fiber";
import { useState, type RefObject } from "react";
import type { Object3D } from "three";
import { After } from "@/features/shared/three/After";
import type { Element } from "@/game/domain/types";
import type { Acting } from "../core/acting";
import { FIGURE_HEIGHT } from "../core/figure";
import { BendingBurst } from "./BendingBurst";
import { BentElement } from "./BendingHands";
import { bentAt, RELEASE_SECONDS } from "./entrance";

/** His entrance's elements: each follows his hands through its own bending, then bursts round his feet as it leaves. */
export function TenzaiEntrance({
  figure,
  size,
  acting,
}: {
  figure: Object3D;
  size: number;
  acting: RefObject<Acting | null>;
}) {
  const [bent, setBent] = useState<readonly Element[]>([]);
  useFrame(() => {
    const now = acting.current;
    const due = now?.clip === "intro" ? bentAt(now.seconds) : [];
    if (due.join() !== bent.join()) setBent(due);
  });
  return bent.map((element) => (
    <group key={element}>
      <BentElement figure={figure} element={element} />
      <group scale={size / FIGURE_HEIGHT}>
        <After seconds={RELEASE_SECONDS[element]}>
          <BendingBurst kind={element} />
        </After>
      </group>
    </group>
  ));
}
