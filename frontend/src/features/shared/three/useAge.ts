import { useRef, useState } from "react";
import { triggerClock } from "./triggerClock";

/** Seconds since the first rendered frame; one-shot effects mount with a fresh key per cast. */
export function useAge(): (now: number) => number {
  const bornAt = useRef<number | null>(null);
  return (now: number) => {
    bornAt.current ??= now;
    return now - bornAt.current;
  };
}

/** For a pooled one-shot that stays mounted: seconds since `trigger` last changed (see triggerClock). */
export function useTriggerAge(trigger: unknown, delay = 0): (now: number) => number {
  const [clock] = useState(triggerClock);
  return (now: number) => clock.age(trigger, now, delay);
}
