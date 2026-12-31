import { describe, expect, it } from "vitest";
import { WHEEL } from "./layout";
import { cardBirdAt, dieAt, drawnAt, pointerAt, wheelAt } from "./show";

const WEDGE = (Math.PI * 2) / WHEEL.wedges;

describe("the Jester's show", () => {
  it("opens the curtain on her pose and leaves it open", () => {
    expect(drawnAt(null)).toBe(0);
    expect(drawnAt(0)).toBeCloseTo(0);
    expect(drawnAt(8)).toBeCloseTo(1);
  });

  it("never turns the wheel back, and stops it square on a wedge", () => {
    for (let since = 0; since < 40; since += 0.1) expect(wheelAt(since + 0.1)).toBeGreaterThanOrEqual(wheelAt(since));
    const wedges = wheelAt(12) / WEDGE;
    expect(wedges).toBeCloseTo(Math.round(wedges));
    expect(wheelAt(15)).toBeCloseTo(wheelAt(14.9));
  });

  it("rests the pointer once the wheel has stopped", () => {
    expect(pointerAt(12)).toBe(0);
    expect(pointerAt(null)).toBe(0);
  });

  it("throws the cards from her hand to behind her", () => {
    expect(cardBirdAt(3, 5, 0)[2]).toBeCloseTo(0.1);
    for (let index = 0; index < 12; index++) expect(cardBirdAt(index, 40, 30)[2]).toBeLessThan(0);
  });

  it("lands the dice flat", () => {
    expect(dieAt(1, null)).toEqual({ up: 0, quarters: 0 });
    expect(dieAt(1, 5)).toEqual({ up: 0, quarters: 6 });
  });
});
