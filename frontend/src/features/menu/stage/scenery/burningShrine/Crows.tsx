"use client";

import { useMemo } from "react";
import { Vector3 } from "three";
import { Bird } from "../kit/Bird";
import { birdParts } from "../kit/birds";
import { useDisposables } from "@/features/characters/shared/disposal";
import type { Struck } from "../kit/struck";
import { crowAt } from "./genjutsu";
import { PERCHES } from "./layout";

/** Her crows, on the torii and by the water; the seal scatters them, and one by one they come back. */
export function Crows({ struck }: { struck: Struck }) {
  const parts = useMemo(() => birdParts("#0b090d"), []);
  useDisposables(parts);
  const spots = useMemo(
    () =>
      PERCHES.map(({ x, y, z, turn }, index) => ({
        perch: new Vector3(x, y, z),
        turn,
        size: 1.15 + (index % 3) * 0.16,
      })),
    [],
  );
  const about = useMemo(() => new Vector3(0, 1.35, -0.35), []);
  return spots.map(({ perch, turn, size }, index) => (
    <Bird
      key={index}
      perch={perch}
      about={about}
      turn={turn}
      index={index}
      size={size}
      flown={() => crowAt(struck(), index)}
      parts={parts}
    />
  ));
}
