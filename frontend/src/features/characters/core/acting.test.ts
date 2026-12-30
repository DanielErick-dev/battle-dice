import { describe, expect, it } from "vitest";
import { handsFull } from "./acting";

const alchemist = { castPropSeconds: 0.9, castImpactSeconds: 2.3, signatureProp: { from: 0.4, to: 3.3 } };

describe("handsFull", () => {
  it("holds the vial from when it's taken out until it's thrown", () => {
    const vialAt = (seconds: number) => handsFull(alchemist, { clip: "cast", seconds }, { cast: 3 }).vial;
    expect([0.5, 1, 2.2, 2.4].map(vialAt)).toEqual([false, true, true, false]);
  });

  it("keeps the wand, but not the blades, through the cast's last pose", () => {
    expect(handsFull(null, { clip: "cast", seconds: 3.1 }, { cast: 3 })).toMatchObject({ blades: false, wand: true });
  });

  it("only brings a gesture's own prop out", () => {
    expect(handsFull(alchemist, { clip: "signature", seconds: 1 }, {})).toEqual({
      blades: false,
      vial: true,
      wand: false,
    });
    expect(handsFull(null, { clip: "signature", seconds: 1 }, {}).vial).toBe(false);
  });

  it("leaves the hands empty the rest of the time", () => {
    expect(handsFull(alchemist, null, {})).toEqual({ blades: false, vial: false, wand: false });
    expect(handsFull(alchemist, { clip: "run", seconds: 1 }, {}).wand).toBe(false);
  });
});
