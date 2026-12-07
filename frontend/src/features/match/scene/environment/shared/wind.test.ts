import { describe, expect, it } from "vitest";
import { pressedAfter } from "./wind";

describe("trodden grass", () => {
  it("lies flat just after a figure passes and stands back up slowly", () => {
    expect(pressedAfter(0)).toBe(1);
    expect(pressedAfter(2)).toBeGreaterThan(pressedAfter(4));
    expect(pressedAfter(4)).toBeGreaterThan(0);
    expect(pressedAfter(30)).toBe(0);
    expect(pressedAfter(-Infinity)).toBe(0);
  });
});
