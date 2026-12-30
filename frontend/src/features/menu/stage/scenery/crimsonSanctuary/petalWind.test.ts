import { describe, expect, it } from "vitest";
import { blow, GUST_EVERY, gustAt, type WindPetal } from "./petalWind";

const HALL = { radius: 1.7, top: 2.2 };
const petal = (at: Partial<WindPetal> = {}): WindPetal => ({
  ...{ x: 1, y: 0, z: 0.3, vx: 0, vy: 0, vz: 0, phase: 0.4, turned: 0 },
  ...at,
});
const run = (one: WindPetal, from: number, seconds: number, each: () => void = () => {}) => {
  for (let step = 0; step < seconds * 60; step++) {
    blow(one, 1 / 60, from + step / 60, HALL);
    each();
  }
};

describe("the hall's wind", () => {
  it("is still, then gusts once a turn and dies down again", () => {
    expect(gustAt(0)).toBe(0);
    expect(gustAt(GUST_EVERY - 1.6)).toBeCloseTo(1);
    expect(gustAt(GUST_EVERY)).toBe(0);
  });

  it("leaves a petal lying where it is until a gust lifts it", () => {
    const one = petal();
    run(one, 0, 7);
    expect([one.x, one.y, one.z, one.turned]).toEqual([1, 0, 0.3, 0]);
    let highest = 0;
    run(one, 7, 4, () => (highest = Math.max(highest, one.y)));
    expect(highest).toBeGreaterThan(0.2);
  });

  it("brings a falling petal down to rest on the marble", () => {
    const one = petal({ y: 0.8 });
    run(one, 0, 7);
    expect(one.y).toBe(0);
  });

  it("keeps petals over the floor through many gusts", () => {
    const one = petal({ x: 1.6, y: 2 });
    let farthest = 0;
    run(one, 0, 60, () => (farthest = Math.max(farthest, Math.hypot(one.x, one.z))));
    expect(farthest).toBeLessThan(HALL.radius + 0.6);
  });
});
