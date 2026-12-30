import { describe, expect, it } from "vitest";
import { between, roundFrom } from "./coat.mjs";
import { amongStops } from "./hairFall.mjs";
import { thickness } from "./hairTips.mjs";
import { lidAt } from "./sharingan.mjs";
import { handedTo } from "./sleeves.mjs";

const total = (shares) => shares.reduce((sum, [, share]) => sum + share, 0);

describe("hanging the coat on its strips", () => {
  it("shares a place between the two stops around it", () => {
    expect(between(0.5, 4)).toEqual([
      [1, 0.5],
      [2, 0.5],
    ]);
    expect(between(1, 4)).toEqual([
      [2, 0],
      [3, 1],
    ]);
    expect(total(between(-3, 4))).toBe(1);
  });

  it("goes once round the hips from the opening", () => {
    expect(roundFrom(0, 0, 1)).toBeCloseTo(0);
    expect(roundFrom(0, 1, 0)).toBeCloseTo(0.25);
    expect(roundFrom(0, 0, -1)).toBeCloseTo(0.5);
    expect(roundFrom(0.2, 0, 1)).toBeGreaterThan(0.9);
  });
});

describe("hanging the hair", () => {
  it("weighs a height between the bones above and below it", () => {
    const stops = [2, 1, 0];
    expect(amongStops(stops, 5)).toEqual([[0, 1]]);
    expect(amongStops(stops, -1)).toEqual([[2, 1]]);
    expect(amongStops(stops, 1.25)).toEqual([
      [0, 0.25],
      [1, 0.75],
    ]);
  });
});

describe("a lock's thickness", () => {
  const sheet = (z, facing) => ({
    facing,
    corners: [
      [-1, -1, z],
      [1, -1, z],
      [0, 1, z],
    ],
  });

  it("is the way through to the surface facing the other way", () => {
    expect(thickness([0, 0, 0.5], 1, [sheet(0.4, -1), sheet(0.1, -1)])).toBeCloseTo(0.1);
  });

  it("is endless with nothing behind it", () => {
    expect(thickness([0, 0, 0.5], 1, [sheet(0.4, 1), sheet(0.9, -1)])).toBe(Infinity);
  });
});

describe("the upper lid", () => {
  it("runs straight between its points and ends with them", () => {
    const lid = [
      [0, 0],
      [2, 1],
    ];
    expect(lidAt(lid, 1)).toBe(0.5);
    expect(lidAt(lid, 3)).toBeNull();
  });
});

describe("handing a sleeve over", () => {
  const held = [
    [1, 0.6],
    [2, 0.4],
  ];

  it("leaves the whole weight with the bones it keeps", () => {
    const handed = handedTo(held, (joint) => joint === 1, 1);
    expect(handed[0][1]).toBeCloseTo(1);
    expect(handed[1][1]).toBeCloseTo(0);
  });

  it("changes nothing where none of them holds it", () => {
    expect(handedTo(held, () => false, 1)).toBe(held);
  });
});
