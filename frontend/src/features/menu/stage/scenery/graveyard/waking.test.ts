import { describe, expect, it } from "vitest";
import { Vector3 } from "three";
import { flightOf } from "../kit/birds";
import { DOWN, UP } from "./layout";
import { callAt, flightAt, heavedAt, SOULS, soulAt } from "./waking";

describe("the graveyard waking", () => {
  it("answers his arms: silent before, loudest while they are up, a murmur after", () => {
    expect(callAt(null)).toBe(0);
    expect(callAt(UP)).toBeCloseTo(1);
    expect(callAt(DOWN)).toBeCloseTo(1);
    expect(callAt(DOWN + 10)).toBeGreaterThan(0);
    expect(callAt(DOWN + 10)).toBeLessThan(0.3);
  });

  it("heaves each headstone up from under the earth, the later ones after", () => {
    expect(heavedAt(null, 0).sunk).toBeCloseTo(1);
    expect(heavedAt(null, 0).shudder).toBe(0);
    expect(heavedAt(0.4, 0).sunk).toBeLessThan(heavedAt(0.4, 3).sunk);
    expect(heavedAt(9, 4).sunk).toBeCloseTo(0);
  });

  it("brings every crow back to the perch it left", () => {
    const perch = new Vector3(0.4, 1.6, -1.2);
    const flight = flightOf(perch, new Vector3(0, 1.7, -1.7), 2);
    expect(flight.getPointAt(0).distanceTo(perch)).toBeCloseTo(0);
    expect(flight.getPointAt(1).distanceTo(perch)).toBeCloseTo(0);
    expect(flightAt(null, 0)).toBeNull();
    expect(flightAt(UP + 1, 0)).toBeGreaterThan(0);
    expect(flightAt(60, 0)).toBeNull();
  });
});

describe("the souls", () => {
  it("lie still until the dead are called, then leave one after another", () => {
    expect(soulAt(null, 0)).toBeNull();
    expect(soulAt(0.1, 0)).not.toBeNull();
    expect(soulAt(0.1, SOULS - 1)).toBeNull();
  });

  it("are dark wherever they start over", () => {
    let last = soulAt(0.1, 0)!;
    for (let since = 0.12; since < 20; since += 0.02) {
      const now = soulAt(since, 0)!;
      if (Math.hypot(now.x - last.x, now.y - last.y, now.z - last.z) > 0.3) {
        expect(last.lit).toBeLessThan(0.05);
        expect(now.lit).toBeLessThan(0.05);
      }
      last = now;
    }
  });
});
