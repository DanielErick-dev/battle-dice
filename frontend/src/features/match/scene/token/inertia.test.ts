import { describe, expect, it } from "vitest";
import { createInertia, stepInertia, type Inertia } from "./inertia";

function run(state: Inertia, frames: number, speed: number | ((frame: number) => number), heading = 0, free = true) {
  let current = state;
  for (let frame = 0; frame < frames; frame++) {
    current = stepInertia(current, typeof speed === "number" ? speed : speed(frame), heading, 1 / 60, free);
  }
  return current;
}

describe("the body's inertia", () => {
  it("leans forward pulling away, then settles into a runner's slight lean", () => {
    const starting = run(createInertia(), 6, (frame) => frame * 0.8);
    expect(starting.pitch).toBeGreaterThan(0.03);
    const cruising = run(starting, 120, 4.5);
    expect(cruising.pitch).toBeGreaterThan(0);
    expect(cruising.pitch).toBeLessThan(starting.pitch + 0.1);
  });

  it("rocks back when braking to a stop and stands straight after", () => {
    const cruising = run(createInertia(), 120, 4.5);
    const braking = run(cruising, 10, (frame) => Math.max(0, 4.5 - frame * 0.5));
    expect(braking.pitch).toBeLessThan(cruising.pitch);
    expect(Math.abs(run(braking, 240, 0).pitch)).toBeLessThan(0.005);
  });

  it("leans into a turn and straightens when not free to move", () => {
    let state = run(createInertia(), 60, 4);
    for (let frame = 0; frame < 20; frame++) state = stepInertia(state, 4, state.heading + 0.03, 1 / 60, true);
    expect(Math.abs(state.roll)).toBeGreaterThan(0.02);
    const held = run(state, 240, 0, state.heading, false);
    expect(Math.abs(held.roll)).toBeLessThan(0.005);
    expect(Math.abs(held.pitch)).toBeLessThan(0.005);
  });

  it("never tips past its limits", () => {
    const jolt = run(createInertia(), 3, (frame) => frame * 50);
    expect(jolt.pitch).toBeLessThanOrEqual(0.2);
  });
});
