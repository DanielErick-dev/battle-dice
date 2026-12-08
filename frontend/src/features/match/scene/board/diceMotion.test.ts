import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { DEFAULT_TIMINGS } from "@/features/shared/config";
import { bounceAt, FACES, heightAt, impactStrength, restingRotation, THROW_SECONDS, vanishAt } from "./diceMotion";

describe("3D die faces", () => {
  it("pairs opposite faces so they add up to 7", () => {
    for (let value = 1; value <= 6; value++) {
      const opposite = FACES[7 - value]?.normal.clone().negate();
      expect(opposite && FACES[value]?.normal.equals(opposite)).toBe(true);
    }
  });

  it.each([1, 2, 3, 4, 5, 6])("rests with %i facing up, whatever the yaw", (value) => {
    for (const yaw of [0, 1.1, 2.7, 4.4]) {
      const up = FACES[value]?.normal.clone().applyQuaternion(restingRotation(value, yaw));
      expect(up?.distanceTo(new Vector3(0, 1, 0))).toBeLessThan(1e-6);
    }
  });
});

describe("the roll's timing", () => {
  it("reveals the result as the die comes to rest, not long after", () => {
    expect(DEFAULT_TIMINGS.diceRollMs).toBeGreaterThanOrEqual(THROW_SECONDS * 1000);
    expect(DEFAULT_TIMINGS.diceRollMs).toBeLessThanOrEqual(THROW_SECONDS * 1000 + 100);
  });
});

describe("the die's bounces", () => {
  it("drops from the full height, then is back at rest height as each hop ends", () => {
    expect(heightAt(0, 0, 2.4)).toBe(2.4);
    expect(heightAt(0, 1, 2.4)).toBe(0);
    expect(heightAt(1, 0, 2.4)).toBe(0);
    expect(heightAt(1, 0.5, 2.4)).toBeCloseTo(0.55);
  });

  it("walks through the segments and rests once the throw is over", () => {
    expect(bounceAt(0)).toEqual({ bounce: 0, local: 0 });
    expect(bounceAt(0.42).bounce).toBe(1);
    expect(bounceAt(THROW_SECONDS)).toEqual({ bounce: 4, local: 0 });
    expect(heightAt(4, 0, 2.4)).toBe(0);
  });

  it("hits hardest on the drop and softer on each later landing", () => {
    const strengths = [1, 2, 3, 4].map(impactStrength);
    expect(strengths[0]).toBe(1);
    for (let index = 1; index < strengths.length; index++) {
      expect(strengths[index]).toBeLessThan(strengths[index - 1] ?? Infinity);
    }
  });

  it("stays whole while resting, then shrinks away", () => {
    expect(vanishAt(THROW_SECONDS)).toBe(0);
    expect(vanishAt(THROW_SECONDS + 10)).toBe(1);
  });
});
