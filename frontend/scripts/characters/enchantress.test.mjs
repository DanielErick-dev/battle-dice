import { describe, expect, it } from "vitest";
import { merged } from "./coat.mjs";
import { downChain } from "./hairStrands.mjs";
import { edgeOf, sideOf } from "./openSkirt.mjs";
import { capped } from "./parting.mjs";
import { magic } from "./velvet.mjs";

describe("an open skirt over legs that show", () => {
  const leg = { facing: 0.9, inside: false, outside: false, beyondEdge: false };

  it("runs its front edge from the hem to the top", () => {
    expect(edgeOf([0.2, 0.1], 0)).toBeCloseTo(0.2);
    expect(edgeOf([0.2, 0.1], 0.5)).toBeCloseTo(0.15);
  });

  it("tells cloth from leg by where it faces and what lies round it", () => {
    expect(sideOf(leg)).toBe(-1);
    expect(sideOf({ ...leg, facing: -0.8 })).toBe(1);
    expect(sideOf({ ...leg, facing: 0 })).toBe(0);
    expect(sideOf({ ...leg, inside: true })).toBe(1);
    expect(sideOf({ ...leg, outside: true, beyondEdge: true })).toBe(-1);
    expect(sideOf({ ...leg, beyondEdge: true })).toBe(1);
  });

  it("leaves a hole of too many edges open", () => {
    const rims = [
      [0, 1],
      [1, 2],
      [2, 0],
    ];
    expect(capped(rims, [0, 1, 2], 3, 3).faces).toHaveLength(9);
    expect(capped(rims, [0, 1, 2], 3, 2).faces).toHaveLength(0);
  });
});

describe("what a vertex hangs from", () => {
  it("names each joint once", () => {
    expect(
      merged([
        [4, 0.5],
        [2, 0.25],
        [4, 0.25],
        [7, 0],
      ]),
    ).toEqual([
      [4, 0.75],
      [2, 0.25],
    ]);
  });

  it("holds a lock's root half by the head and its tip by the last joint", () => {
    const shares = (down) => Object.fromEntries(downChain(down, 6).filter(([, share]) => share > 1e-9));
    expect(shares(0)[-1]).toBeCloseTo(0.5);
    expect(shares(0)[0]).toBeCloseTo(0.5);
    expect(shares(1)[4]).toBeCloseTo(1);
  });
});

describe("the light of what is magic", () => {
  it("shines from the skirt's discs and the signs on her skin, not from velvet or plain skin", () => {
    expect(magic([235, 120, 40], true)).toBe(1);
    expect(magic([90, 10, 20], true)).toBe(0);
    expect(magic([240, 130, 140], false)).toBe(1);
    expect(magic([205, 163, 152], false)).toBe(0);
  });
});
