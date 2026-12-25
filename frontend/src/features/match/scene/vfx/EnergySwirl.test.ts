import { describe, expect, it } from "vitest";
import { swirlPower } from "./EnergySwirl";

describe("swirlPower", () => {
  it("flares up from nothing and holds while it has no end", () => {
    expect(swirlPower(0, Infinity)).toBe(0);
    expect(swirlPower(0.4, Infinity)).toBe(1);
    expect(swirlPower(600, Infinity)).toBe(1);
  });

  it("dies down before its time is up and never comes back", () => {
    expect(swirlPower(1.5, 3)).toBe(1);
    expect(swirlPower(2.7, 3)).toBeCloseTo(0.5);
    expect(swirlPower(3, 3)).toBe(0);
    expect(swirlPower(9, 3)).toBe(0);
  });
});
