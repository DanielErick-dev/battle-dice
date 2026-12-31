"use client";

import { PerformanceMonitor } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useEffect, useState } from "react";
import { sharpest, SHARPNESS } from "./sharpness";

/** Kept from one character to the next: a computer that can't keep up doesn't find it out again on every stage. */
let learned = 0;

/** Draws the stage less sharply while the computer can't keep up with it; it never climbs back, or it would flicker. */
export function StagePace() {
  const setDpr = useThree((state) => state.setDpr);
  const [step, setStep] = useState(learned);
  useEffect(() => {
    learned = step;
    setDpr(sharpest(step, window.devicePixelRatio));
  }, [step, setDpr]);
  // Keyed: a monitor judges afresh, on frames drawn at the new sharpness.
  return step < SHARPNESS.length - 1 && <PerformanceMonitor key={step} onDecline={() => setStep(step + 1)} />;
}
