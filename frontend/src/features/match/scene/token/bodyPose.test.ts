import { describe, expect, it } from "vitest";
import { bodyPose, idleSeed, type BodyPoseInput } from "./bodyPose";

const REST: BodyPoseInput = {
  now: 0,
  own: 0,
  yaw: 0,
  hover: 0,
  spin: 0,
  sunk: 0,
  through: 1,
  lunge: 0,
  reel: 0,
  flinch: { dip: 0, stagger: 0, lean: 0 },
  inertia: { pitch: 0, roll: 0 },
  stillness: 0,
};

describe("the figure's body pose", () => {
  it("stands plain at rest", () => {
    const pose = bodyPose(REST);
    expect(pose.position).toEqual([0, 0, 0]);
    expect(pose.scale).toEqual([1, 1, 1]);
  });

  it("hops highest halfway through a spin and turns a full circle by its end", () => {
    expect(bodyPose({ ...REST, spin: 0.5 }).position[1]).toBeCloseTo(0.9);
    expect(bodyPose({ ...REST, spin: 1 }).rotation[1]).toBeCloseTo(Math.PI * 2);
  });

  it("lunges along its facing and a hit pushes it back", () => {
    const facingX = Math.PI / 2;
    expect(bodyPose({ ...REST, yaw: facingX, lunge: 0.3 }).position[0]).toBeCloseTo(0.3);
    expect(
      bodyPose({ ...REST, yaw: facingX, lunge: 0.3, flinch: { dip: 0, stagger: 0.5, lean: 0 } }).position[0],
    ).toBeCloseTo(-0.2);
  });

  it("breathes only while standing still", () => {
    const moving = bodyPose({ ...REST, now: 1, stillness: 0 });
    const still = bodyPose({ ...REST, now: 1, stillness: 1 });
    expect(moving.scale[1]).toBe(1);
    expect(still.scale[1]).not.toBe(1);
  });

  it("gives each player a steady seed from 0 to 1", () => {
    expect(idleSeed("morwen")).toBe(idleSeed("morwen"));
    expect(idleSeed("morwen")).toBeGreaterThanOrEqual(0);
    expect(idleSeed("morwen")).toBeLessThan(1);
  });
});
