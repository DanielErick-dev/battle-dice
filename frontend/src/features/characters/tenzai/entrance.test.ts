import { describe, expect, it } from "vitest";
import { bentAt, burstDelay, releasedAt } from "./entrance";

describe("Tenzai's entrance", () => {
  it("lets the elements go one after the other", () => {
    const order = (["water", "earth", "fire", "wind"] as const).map(releasedAt);
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it("starts with water alone and ends with nothing left in the air", () => {
    expect(bentAt(0)).toEqual(["water"]);
    expect(bentAt(releasedAt("wind"))).toContain("wind");
    expect(bentAt(20)).toEqual([]);
  });

  it("bursts an element as it leaves his hands, and anything else at once", () => {
    expect(burstDelay("fire")).toBe(1.06);
    expect(burstDelay("convergence")).toBeGreaterThan(0);
    expect(burstDelay("explosion")).toBe(0);
  });
});
