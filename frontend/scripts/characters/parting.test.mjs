import { describe, expect, it } from "vitest";
import { capped, thinnestParting } from "./parting.mjs";

describe("parting what a remesh fused", () => {
  // Two squares, 0-3 and 4-7, held together by the single link 3-4.
  const square = (at) => [
    [at, at + 1],
    [at + 1, at + 2],
    [at + 2, at + 3],
    [at + 3, at],
  ];

  it("cuts the thinnest bridge and keeps each side whole", () => {
    const side = thinnestParting(
      8,
      [...square(0), ...square(4), [3, 4]],
      (point) => point === 0,
      (point) => point === 6,
    );
    expect([...side]).toEqual([1, 1, 1, 1, 0, 0, 0, 0]);
  });

  it("leaves what nothing ties to the source on the other side", () => {
    const side = thinnestParting(
      3,
      [[0, 1]],
      (point) => point === 0,
      () => false,
    );
    expect([...side]).toEqual([1, 1, 0]);
  });
});

describe("capping the holes left", () => {
  const own = [0, 1, 2, 3, 4, 5, 6, 7];

  it("fans each rim from a middle of its own", () => {
    const rims = [
      [0, 1],
      [1, 2],
      [2, 0],
      [4, 5],
      [5, 6],
      [6, 4],
    ];
    const { faces, middles } = capped(rims, own, 8);
    expect(middles).toEqual([
      [0, 1, 2],
      [4, 5, 6],
    ]);
    expect(faces.slice(0, 3)).toEqual([0, 1, 8]);
    expect(faces.slice(-3)).toEqual([6, 4, 9]);
  });

  it("skips a rim too short to be a hole", () => {
    expect(capped([[0, 1]], own, 8).faces).toEqual([]);
  });
});
