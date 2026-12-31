"use client";

import { PerformanceMonitor } from "@react-three/drei";
import { useState } from "react";
import { SHARPNESS } from "./sharpness";

/** Kept from one character to the next: a computer that can't keep up doesn't find it out again on every stage. */
let learned = 0;

/** How far the stage has stepped down its sharpness, for the Canvas's `dpr`: set any other way, each render undoes it. */
export function useStagePace(): { step: number; slower: () => void } {
  const [step, setStep] = useState(learned);
  const slower = () => {
    learned = Math.max(learned, step + 1);
    setStep(step + 1);
  };
  return { step, slower };
}

/** Asks for a less sharp stage while the computer can't keep up; it never climbs back, or it would flicker. */
export function StagePace({ step, slower }: ReturnType<typeof useStagePace>) {
  // Keyed: a monitor judges afresh, on frames drawn at the new sharpness.
  return step < SHARPNESS.length - 1 && <PerformanceMonitor key={step} onDecline={slower} />;
}
