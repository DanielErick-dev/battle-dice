import { describe, expect, it } from "vitest";
import { beatAt, pendulumAt, REWIND_BEATS, REWIND_SECONDS, livedAt, puffAt } from "./clockwork";
import { gear, meshed, pitchRadius } from "./gears";

describe("beatAt", () => {
  it("stands still until woken, runs back, then on a beat a second", () => {
    expect(beatAt(null)).toBe(0);
    expect(beatAt(REWIND_SECONDS / 2)).toBeCloseTo(-REWIND_BEATS / 2);
    expect(beatAt(REWIND_SECONDS + 3.9)).toBeCloseTo(-REWIND_BEATS + 4);
  });

  it("never leaps between frames", () => {
    for (let t = 0; t < 6; t += 0.01) expect(Math.abs(beatAt(t + 0.01) - beatAt(t))).toBeLessThan(0.4);
  });
});

describe("pendulumAt", () => {
  it("hangs until time runs on, and starts from rest", () => {
    expect(pendulumAt(null)).toBe(0);
    expect(pendulumAt(REWIND_SECONDS)).toBeCloseTo(0);
    expect(Math.abs(pendulumAt(REWIND_SECONDS + 4))).toBeCloseTo(0.42);
  });
});

describe("meshed", () => {
  /** Where `direction` falls on a wheel, in teeth: 0 on a tooth, 0.5 in a gap. */
  const phase = (direction: number, turned: number, teeth: number) => {
    const at = ((direction - turned) * teeth) / (Math.PI * 2);
    return at - Math.floor(at);
  };

  it.each([0, 0.3, 1.7, -2.4])("puts a tooth in the other wheel's gap at %f", (driver) => {
    const direction = -0.7;
    const turned = meshed(driver, 28, 17, direction);
    const [mine, theirs] = [phase(direction, driver, 28), phase(direction + Math.PI, turned, 17)];
    expect(Math.cos((mine + theirs) * Math.PI * 2)).toBeCloseTo(-1);
  });

  it("turns them opposite ways, the smaller one faster", () => {
    expect(meshed(1, 40, 20, 0) - meshed(0, 40, 20, 0)).toBeCloseTo(-2);
  });
});

it("cuts a gear as wide as its teeth reach", () => {
  const geometry = gear(24, 0.03, 0.05, 5);
  geometry.computeBoundingBox();
  const reach = geometry.boundingBox!.max.x;
  expect(reach).toBeGreaterThan(pitchRadius(24, 0.03));
  expect(reach).toBeLessThan(pitchRadius(24, 0.03) + 0.04);
});

describe("the living things of the works", () => {
  it("go back through their lives as time does, then on again without a jump", () => {
    expect(livedAt(null)).toBe(0);
    expect(livedAt(REWIND_SECONDS / 2)).toBeLessThan(0);
    expect(livedAt(REWIND_SECONDS)).toBeCloseTo(livedAt(REWIND_SECONDS - 1e-6));
    expect(livedAt(REWIND_SECONDS + 2) - livedAt(REWIND_SECONDS + 1)).toBeCloseTo(1);
  });

  it("let steam off only once time runs on", () => {
    expect(puffAt(null, 3, 0)).toBeNull();
    expect(puffAt(REWIND_SECONDS - 0.1, 3, 0)).toBeNull();
    expect(puffAt(REWIND_SECONDS + 4.5, 3, 0)).toBeCloseTo(0.5);
  });
});
