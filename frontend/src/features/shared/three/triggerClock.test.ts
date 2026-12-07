import { describe, expect, it } from "vitest";
import { triggerClock } from "./triggerClock";

describe("triggerClock", () => {
  it("stays over while the trigger is null", () => {
    const clock = triggerClock();
    expect(clock.age(null, 5)).toBe(Infinity);
    expect(clock.age(undefined, 6)).toBe(Infinity);
    expect(clock.age(false, 7)).toBe(Infinity);
  });

  it("counts from the frame a trigger first shows", () => {
    const clock = triggerClock();
    expect(clock.age(3, 10)).toBe(0);
    expect(clock.age(3, 10.5)).toBe(0.5);
  });

  it("restarts on a new trigger and ends when it clears", () => {
    const clock = triggerClock();
    clock.age(1, 0);
    expect(clock.age(2, 4)).toBe(0);
    expect(clock.age(2, 5)).toBe(1);
    expect(clock.age(null, 6)).toBe(Infinity);
    expect(clock.age(2, 7)).toBe(0);
  });

  it("holds back by the delay", () => {
    const clock = triggerClock();
    expect(clock.age("a", 1, 0.3)).toBeCloseTo(-0.3);
    expect(clock.age("a", 1.5, 0.3)).toBeCloseTo(0.2);
  });
});
