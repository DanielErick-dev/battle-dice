import { describe, expect, it } from "vitest";
import { BURST_SECONDS, GATHER_SECONDS, helixAt, helixInto, helixPower } from "./helix";
import { createChain } from "./stream";

const out = ([x, , z]: readonly number[]) => Math.hypot(x!, z!);

describe("the Convergence's helix", () => {
  it("climbs and draws in until it bursts outwards", () => {
    expect(helixAt(0, 0, GATHER_SECONDS)[1]).toBeGreaterThan(helixAt(0, 0, 0.1)[1]);
    expect(out(helixAt(0, 0, GATHER_SECONDS))).toBeLessThan(out(helixAt(0, 0, 0)));
    expect(out(helixAt(0, 0, GATHER_SECONDS + BURST_SECONDS))).toBeGreaterThan(2.5);
  });

  it("never passes through him or under the ground", () => {
    for (let t = 0; t < GATHER_SECONDS + BURST_SECONDS; t += 0.05)
      for (let share = 0; share <= 1; share += 0.1) {
        const at = helixAt(1, share, t);
        expect(out(at)).toBeGreaterThan(0.5);
        expect(at[1]).toBeGreaterThan(0);
      }
  });

  it("lies in one smooth line and dies out", () => {
    const chain = createChain(40);
    helixInto(chain, 0, 1);
    for (let i = 3; i < chain.length; i += 3)
      expect(
        Math.hypot(chain[i]! - chain[i - 3]!, chain[i + 1]! - chain[i - 2]!, chain[i + 2]! - chain[i - 1]!),
      ).toBeLessThan(0.2);
    expect(helixPower(0.6)).toBe(1);
    expect(helixPower(GATHER_SECONDS + BURST_SECONDS)).toBeCloseTo(0);
  });
});
