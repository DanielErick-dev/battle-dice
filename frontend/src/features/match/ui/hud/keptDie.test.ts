import { describe, expect, it } from "vitest";
import { keptDieIndex } from "./keptDie";

describe("keptDieIndex", () => {
  it("keeps the highest die whatever the bonus does to the total", () => {
    expect(keptDieIndex([2, 5], true)).toBe(1);
    expect(keptDieIndex([6, 1], true)).toBe(0);
  });

  it("keeps only the first of two equal dice", () => {
    expect(keptDieIndex([4, 4], true)).toBe(0);
  });

  it("keeps none apart when every die counts", () => {
    expect(keptDieIndex([2, 5], false)).toBe(-1);
    expect(keptDieIndex([3], true)).toBe(-1);
  });
});
