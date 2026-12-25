import { describe, expect, it } from "vitest";
import {
  GATE_AHEAD,
  GATE_DIVE_SECONDS,
  GATE_EXIT_SECONDS,
  GATE_OPEN_SECONDS,
  stepGateDive,
  type GateDive,
} from "./gateDive";

const IN = { id: 1, phase: "in" } as const;
const OUT = { id: 1, phase: "out" } as const;

describe("the dive through the Mystic Gate", () => {
  it("waits for the portal to open, goes through it, and comes out behind the new tile once there", () => {
    let dive: GateDive | null = null;
    const step = (now: number, signal: typeof IN | typeof OUT | null, settled = true) => {
      const next = stepGateDive(dive, signal, now, settled);
      dive = next.dive;
      return next;
    };
    expect(step(0, IN)).toMatchObject({ lunge: 0, through: 1 });
    const leapt = GATE_OPEN_SECONDS;
    step(leapt, IN);
    expect(step(leapt + 0.2, IN).lunge).toBe(0);
    const inside = step(leapt + 1.2, IN);
    expect(inside.lunge).toBeGreaterThan(GATE_AHEAD);
    expect(inside.through).toBe(0);
    step(leapt + GATE_DIVE_SECONDS, IN);
    // Unseen while it crosses the board.
    expect(step(5, OUT, false).through).toBe(0);
    step(6, OUT);
    expect(step(6, OUT).lunge).toBeCloseTo(-GATE_AHEAD);
    expect(step(6 + GATE_EXIT_SECONDS, OUT)).toMatchObject({ dive: null, through: 1 });
  });

  it("does nothing to anyone else", () => {
    expect(stepGateDive(null, null, 3, true)).toEqual({ dive: null, lunge: 0, hop: 0, through: 1 });
  });
});
