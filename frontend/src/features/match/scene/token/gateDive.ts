/** The Mystic Gate card or a shortcut tile: the figure dives into a portal opened before it, then bursts out of another at the far end. */
import { DEFAULT_TIMINGS } from "@/features/shared/config";
import { easeInOut } from "./motion";

/** The portal stands open before anyone jumps. */
export const GATE_OPEN_SECONDS = DEFAULT_TIMINGS.gateOpenMs / 1000 - 1.3;
/** The leap clip's feet leave the ground this far into it, and the body is through the portal by then. */
const TAKEOFF_SECONDS = 0.6;
const THROUGH_SECONDS = 1.15;
export const GATE_DIVE_SECONDS = 1.25;
export const GATE_EXIT_SECONDS = 0.65;
/** How far ahead of the figure's feet the portal stands (and how far behind, coming out). */
export const GATE_AHEAD = 1.55;
/** The lunge at which the figure starts and ends going through the portal's surface. */
const ENTERS = GATE_AHEAD - 0.75;
const GONE = GATE_AHEAD + 0.1;

export interface GateDive {
  id: number;
  since: number;
  stage: "opening" | "diving" | "gone" | "emerging";
}

export interface GateStep {
  dive: GateDive | null;
  /** Along the figure's facing, from its own spot. */
  lunge: number;
  /** Off the ground. */
  hop: number;
  /** 1 all on this side of the portal, 0 all swallowed. */
  through: number;
}

const OUTSIDE = { lunge: 0, hop: 0, through: 1 };

/** Steps the dive by the clock: `phase` is what the view shows, `settled` that the token has come to its new tile. */
export function stepGateDive(
  dive: GateDive | null,
  signal: { id: number; phase: "in" | "out" } | null,
  now: number,
  settled: boolean,
): GateStep {
  if (signal?.phase === "in" && dive?.id !== signal.id) dive = { id: signal.id, since: now, stage: "opening" };
  if (!dive) return { dive: null, ...OUTSIDE };
  const elapsed = now - dive.since;
  switch (dive.stage) {
    case "opening":
      if (elapsed >= GATE_OPEN_SECONDS) dive = { ...dive, stage: "diving", since: now };
      return { dive, ...OUTSIDE };
    case "diving": {
      const flown = Math.min(1, Math.max(0, (elapsed - TAKEOFF_SECONDS) / (THROUGH_SECONDS - TAKEOFF_SECONDS)));
      const lunge = GONE * flown;
      if (elapsed >= GATE_DIVE_SECONDS) dive = { ...dive, stage: "gone", since: now };
      return { dive, lunge, hop: 0, through: 1 - Math.min(1, Math.max(0, (lunge - ENTERS) / (GONE - ENTERS))) };
    }
    case "gone":
      if (signal?.phase !== "in" && settled) dive = { ...dive, stage: "emerging", since: now };
      return { dive, lunge: 0, hop: 0, through: 0 };
    case "emerging": {
      const out = Math.min(1, elapsed / GATE_EXIT_SECONDS);
      return {
        dive: out >= 1 ? null : dive,
        lunge: -GATE_AHEAD * (1 - easeInOut(out)),
        hop: Math.sin(Math.PI * (0.35 + 0.65 * out)) * 0.8,
        through: Math.min(1, out / 0.35),
      };
    }
  }
}
