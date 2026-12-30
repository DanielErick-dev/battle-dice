import { describe, expect, it } from "vitest";
import { covered, facePieces, grown, packed } from "./facePaint.mjs";

describe("facePieces", () => {
  it("keeps whole pieces that hold some of the face, and only those", () => {
    // Two triangles sharing an edge, and one apart.
    const indices = [0, 1, 2, 2, 1, 3, 4, 5, 6];
    expect(facePieces(indices, Uint8Array.from([1, 0, 0, 0, 0, 0, 0]))).toEqual([[0, 3]]);
    expect(facePieces(indices, Uint8Array.from([0, 0, 0, 0, 0, 1, 0]))).toEqual([[6]]);
  });
});

describe("packed", () => {
  it("sets the boxes apart inside the room, or says they don't fit", () => {
    const boxes = [
      { width: 4, height: 2 },
      { width: 6, height: 5 },
      { width: 5, height: 3 },
    ];
    expect(packed(boxes, 10, 8)).toEqual([
      { x: 5, y: 5 },
      { x: 0, y: 0 },
      { x: 0, y: 5 },
    ]);
    expect(packed(boxes, 10, 6)).toBeNull();
  });
});

describe("covered", () => {
  it("takes the texels inside a triangle, whichever way round it's listed", () => {
    const corners = [
      [0, 0],
      [4, 0],
      [0, 4],
    ];
    const mask = covered([corners], 4, 4);
    expect([mask[0], mask[1], mask[15]]).toEqual([1, 1, 0]);
    expect(covered([corners.toReversed()], 4, 4)).toEqual(mask);
  });
});

describe("grown", () => {
  it("spreads the piece's colour over everything round it", () => {
    const colours = Buffer.alloc(9 * 3);
    colours.set([200, 150, 120], 4 * 3);
    const mask = new Uint8Array(9);
    mask[4] = 1;
    const spread = grown(colours, mask, 3);
    for (let at = 0; at < 9; at++) expect([...spread.subarray(at * 3, at * 3 + 3)]).toEqual([200, 150, 120]);
  });
});
