import { describe, expect, it } from "vitest";
import { walked } from "./walked";

describe("a walk onto the stage", () => {
  it("runs from start to end without a jump where it begins to brake", () => {
    expect(walked(0, 0.68)).toBe(0);
    expect(walked(1, 0.68)).toBe(1);
    expect(walked(0.68, 0.68)).toBeCloseTo(walked(0.68 - 1e-9, 0.68), 6);
  });

  it("keeps one pace, then only slows", () => {
    const paces = Array.from({ length: 50 }, (_, step) => walked((step + 1) / 50, 0.68) - walked(step / 50, 0.68));
    expect(paces[0]).toBeCloseTo(paces[30]!, 6);
    for (let step = 35; step < 50; step++) expect(paces[step]!).toBeLessThan(paces[step - 1]!);
  });
});
