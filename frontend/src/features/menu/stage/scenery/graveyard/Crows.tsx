"use client";

import { useMemo } from "react";
import { Vector3 } from "three";
import { Bird } from "../kit/Bird";
import { birdParts } from "../kit/birds";
import { useDisposables } from "@/features/characters/shared/disposal";
import type { Struck } from "../kit/struck";
import { MOON, PERCHES, TREE } from "./layout";
import { flightAt } from "./waking";

const MOON_MIDDLE = new Vector3(MOON.x, MOON.y, MOON.z);
const LIMBS = PERCHES.map(({ x, y }) => new Vector3(TREE.x + x, y + 0.035, TREE.z + 0.02));

/** Crows on the dead tree: they shift and look about, burst away as the dead are called, and come back to their perches. */
export function Crows({ struck }: { struck: Struck }) {
  const parts = useMemo(() => birdParts("#050608"), []);
  useDisposables(parts);
  return PERCHES.map(({ turn }, index) => (
    <Bird
      key={index}
      perch={LIMBS[index]!}
      about={MOON_MIDDLE}
      turn={turn}
      index={index}
      flown={() => flightAt(struck(), index)}
      parts={parts}
    />
  ));
}
