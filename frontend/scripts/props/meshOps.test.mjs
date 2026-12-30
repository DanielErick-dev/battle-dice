import { describe, expect, it } from "vitest";
import { largestPiece } from "./meshOps.mjs";

describe("largestPiece", () => {
  it("keeps the biggest piece, joined across seams, and leaves the crumbs", () => {
    // Vertices 1 and 3 share a place (a seam); 6 to 8 hang alone.
    const places = ["a", "b", "c", "b", "c", "d", "x", "y", "z"];
    expect(largestPiece([6, 7, 8, 0, 1, 2, 3, 4, 5], (vertex) => places[vertex])).toEqual([3, 6]);
  });
});
