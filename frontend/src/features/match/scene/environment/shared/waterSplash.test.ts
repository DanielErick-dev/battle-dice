import { afterEach, describe, expect, it } from "vitest";
import { splashAge, splashQueue, splashWater, SPLASH_SLOTS } from "./waterSplash";

afterEach(() => splashQueue.reset());

describe("splashes on the water", () => {
  it("start on the next frame they're drawn", () => {
    splashWater(3, 4, 0.5);
    const [splash] = splashQueue.slots;
    expect(splashAge(splash!, 10)).toBe(99);
    splashQueue.stamp(10);
    expect(splashAge(splash!, 10.5)).toBeCloseTo(0.5);
    expect(splash).toMatchObject({ x: 3, z: 4, size: 0.5 });
  });

  it("take the oldest slot once all are in use", () => {
    for (let index = 0; index <= SPLASH_SLOTS; index++) splashWater(index, 0);
    expect(splashQueue.slots[0]?.x).toBe(SPLASH_SLOTS);
    expect(splashQueue.slots[1]?.x).toBe(1);
  });
});
