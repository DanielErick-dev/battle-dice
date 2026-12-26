import { describe, expect, it } from "vitest";
import { cheer, CHEER_SECONDS, STANDING } from "./podiumMotion";

const FRAME = 1 / 120;
const frames = Array.from({ length: Math.ceil((CHEER_SECONDS * 3) / FRAME) }, (_, frame) => cheer(frame * FRAME));

describe("the champion's cheer", () => {
  it("stands still before it starts", () => {
    expect(cheer(-1)).toEqual(STANDING);
  });

  it("jumps without ever sinking into the podium", () => {
    expect(Math.max(...frames.map(({ lift }) => lift))).toBeGreaterThan(0.2);
    expect(Math.min(...frames.map(({ lift }) => lift))).toBeGreaterThanOrEqual(0);
  });

  it("never snaps from one frame to the next", () => {
    frames.slice(1).forEach((frame, index) => {
      const before = frames[index] ?? STANDING;
      expect(Math.abs(frame.lift - before.lift)).toBeLessThan(0.03);
      expect(Math.abs(frame.stretch - before.stretch)).toBeLessThan(0.02);
      // A finished spin faces the same way as no spin.
      expect(1 - Math.cos(frame.turn - before.turn)).toBeLessThan(0.02);
    });
  });

  it("jumps only once", () => {
    const takeOffs = frames.filter(({ lift }, index) => lift > 0 && (frames[index - 1]?.lift ?? 0) === 0);
    expect(takeOffs).toHaveLength(1);
    expect(cheer(CHEER_SECONDS * 1.3)).toEqual(STANDING);
  });
});
