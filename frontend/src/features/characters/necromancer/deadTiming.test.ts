import { describe, expect, it } from "vitest";
import { DEAD_MS, DICE_STOP, DUEL_BLOW, duelClip } from "./deadTiming";

describe("a duel with a skeleton", () => {
  it("the dice stop before anyone strikes, and the blow lands while the match still waits", () => {
    expect(DICE_STOP).toBeLessThan(DUEL_BLOW - 0.5);
    expect(DUEL_BLOW).toBeLessThan((DEAD_MS.duel + DEAD_MS.blow) / 1000);
  });

  it("only the winner strikes: a beaten skeleton falls apart without raising its claws", () => {
    expect(duelClip(0.5, true)).toBe("wait");
    expect(duelClip(DUEL_BLOW - 0.01, true)).toBe("wait");
    expect(duelClip(DUEL_BLOW, true)).toBe("crumble");
    expect(duelClip(0.5, false)).toBe("wait");
    expect(duelClip(DUEL_BLOW, false)).toBe("attack");
  });
});
