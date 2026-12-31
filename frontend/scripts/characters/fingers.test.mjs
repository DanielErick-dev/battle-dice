import { describe, expect, it } from "vitest";
import { sortFingers, splitShare } from "./fingers.mjs";

const bone = (name, at, ...children) => ({ name, at, getName: () => name, listChildren: () => children });

describe("sortFingers", () => {
  it("tells the fingers by where they are, whatever they are called", () => {
    const pinky = bone("Index1", [0, 0, 0], bone("p1", [0, -1, -3], bone("p2", [0, -2, -3])));
    const ring = bone("Thumb1", [0, 0, 0], bone("r1", [0, -1, -2], bone("r2", [0, -2, -2])));
    const middle = bone("Middle1", [0, 0, 0], bone("m1", [0, -1, -1], bone("m2", [0, -2, -1])));
    const fork = bone("b", [0, 0, 0], bone("i1", [0, -1, 0], bone("i2", [0, -2, 0])), bone("t1", [0, 0, 0.2]));
    const hand = bone("LeftHand", [0, 0, 0], pinky, fork, ring, middle);
    const { index, thumb, others } = sortFingers(hand, ({ at }) => at);
    expect(index.map(({ name }) => name)).toEqual(["i1", "i2"]);
    expect(thumb.map(({ name }) => name)).toEqual(["t1"]);
    expect(others.map(([knuckle]) => knuckle.name)).toEqual(["m1", "r1", "p1"]);
  });

  it("refuses a hand that forks nowhere", () => {
    expect(() => sortFingers(bone("LeftHand", [0, 0, 0]), ({ at }) => at)).toThrow("LeftHand");
  });
});

describe("splitShare", () => {
  it("gives the new joint what lies past the middle, easing across it", () => {
    const share = (y) => splitShare([0, y, 0], [0, 0, 0], [0, 2, 0]);
    expect(share(0.2)).toBe(0);
    expect(share(1)).toBeCloseTo(0.5);
    expect(share(1.9)).toBe(1);
  });
});
