import { describe, expect, it } from "vitest";
import { clearTurn } from "./clearView";

const FRONT = { x: 0, z: 1 };
const HERE = { x: 0, z: 0 };

describe("a front shot past a crowd", () => {
  it("films straight on with nobody in the way", () => {
    expect(clearTurn(HERE, FRONT, 6, [])).toBe(0);
    expect(
      clearTurn(HERE, FRONT, 6, [
        { x: 0, z: -2 },
        { x: 0, z: 9 },
      ]),
    ).toBe(0);
  });

  it("swings to the open side of whoever stands in front", () => {
    const left = clearTurn(HERE, FRONT, 6, [{ x: 0.6, z: 2 }]);
    const right = clearTurn(HERE, FRONT, 6, [{ x: -0.6, z: 2 }]);
    expect(left).toBeLessThan(0);
    expect(right).toBeGreaterThan(0);
  });
});
