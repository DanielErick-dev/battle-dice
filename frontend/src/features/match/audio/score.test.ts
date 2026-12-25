import { describe, expect, it } from "vitest";
import { seededRandom } from "@/game/domain/core/random";
import { notesAt, PROGRESSION, STEPS_PER_CHORD } from "./score";

const D_PHRYGIAN = [2, 3, 5, 7, 9, 10, 0];
const PASS = STEPS_PER_CHORD * PROGRESSION.length;
const play = (seed: number) => {
  const random = seededRandom(seed);
  return Array.from({ length: PASS }, (_, step) => notesAt(step, random));
};

describe("the background music", () => {
  it("never leaves its scale", () => {
    const pitched = play(1)
      .flat()
      .filter(({ midi }) => midi > 0);
    expect(pitched.every(({ midi }) => D_PHRYGIAN.includes(midi % 12))).toBe(true);
  });

  it("holds each chord past the next one, so it never falls silent", () => {
    const steps = play(2);
    PROGRESSION.forEach((chord, index) => {
      const pads = steps[index * STEPS_PER_CHORD]?.filter(({ voice }) => voice === "pad") ?? [];
      expect(pads.map(({ midi }) => midi)).toEqual(chord);
    });
  });

  it("rings its bells sparsely, and differently each pass", () => {
    const bells = (seed: number) => play(seed).map((notes) => notes.find(({ voice }) => voice === "bell")?.midi ?? 0);
    const rung = bells(3).filter((midi) => midi > 0).length;
    expect(rung).toBeGreaterThan(4);
    expect(rung).toBeLessThan(PASS / 2);
    expect(bells(3)).not.toEqual(bells(4));
  });
});
