"use client";

import { useMemo } from "react";
import { Vector3 } from "three";
import { Bird } from "../kit/Bird";
import { birdParts } from "../kit/birds";
import { useDisposables } from "@/features/characters/shared/disposal";
import { ABOVE_FLOOR } from "../kit/geometry";
import type { Struck } from "../kit/struck";
import { SCALE, TALL } from "./layout";
import { dovesAt } from "./weighing";

const ABOUT = new Vector3(0, SCALE.pivot - 0.25, SCALE.z - 0.1);
const TOP = TALL.height + 0.03;
const DOVES = [
  { at: new Vector3(-TALL.x - 0.07, TOP, TALL.z + 0.06), turn: 0.7 },
  { at: new Vector3(-TALL.x + 0.07, TOP, TALL.z + 0.02), turn: 0.2 },
  { at: new Vector3(TALL.x + 0.02, TOP, TALL.z + 0.07), turn: -0.5 },
  { at: new Vector3(TALL.x - 0.08, TOP, TALL.z - 0.03), turn: 0.4 },
];

/** White doves that ride her columns up out of the floor, take fright as they lock home, and settle on them again. */
export function Doves({ struck }: { struck: Struck }) {
  const parts = useMemo(() => {
    const parts = birdParts("#cfc8bb");
    parts.material.setValues({ emissive: "#14110e", clippingPlanes: ABOVE_FLOOR });
    return parts;
  }, []);
  useDisposables(parts);
  return DOVES.map(({ at, turn }, index) => (
    <Bird
      key={index}
      perch={at}
      about={ABOUT}
      turn={turn}
      index={index}
      size={0.95}
      flown={() => dovesAt(struck(), index)}
      parts={parts}
    />
  ));
}
