import { describe, expect, it } from "vitest";
import {
  joinParts,
  parsePart,
  pinHorizontally,
  sampleChannel,
  softened,
  speedUp,
  trimEnd,
  trimStart,
  withFingers,
  withGrip,
} from "./channels.mjs";

const hips = (times, values) => ({
  bone: "mixamorig:Hips",
  path: "translation",
  interpolation: "LINEAR",
  times,
  values,
  size: 3,
});
const spin = (times, values) => ({
  bone: "mixamorig:Spine",
  path: "rotation",
  interpolation: "LINEAR",
  times,
  values,
  size: 1,
});

describe("sequence parts", () => {
  it("reads every field of file@from-to*speed:mode", () => {
    expect(parsePart("stand-up@1.5-6.4*1.4:grounded")).toEqual({
      file: "stand-up",
      from: 1.5,
      to: 6.4,
      speed: 1.4,
      mode: "grounded",
    });
    expect(parsePart("sway")).toEqual({
      file: "sway",
      from: undefined,
      to: undefined,
      speed: undefined,
      mode: undefined,
    });
    expect(parsePart("lunge@0.4").from).toBe(0.4);
  });

  it("refuses a part it can't read", () => {
    expect(() => parsePart("@1")).toThrow();
  });
});

describe("trimming", () => {
  it("starts at `from`, shifted to zero, with the hips moved back over the start spot", () => {
    const [trimmed] = trimStart([hips([0, 1, 2], [0, 1, 0, 2, 1, 5, 4, 1, 9])], 2);
    // Kept from frame 1 (one before `from`), x and z shifted so it stands where frame 0 did.
    expect(trimmed.times).toEqual([0, 0]);
    expect(trimmed.values).toEqual([0, 1, 0, 2, 1, 4]);
  });

  it("keeps one keyframe past `to`", () => {
    const [trimmed] = trimEnd([spin([0, 1, 2, 3], [0, 1, 2, 3])], 1.5);
    expect(trimmed.times).toEqual([0, 1, 2]);
    expect(trimmed.values).toEqual([0, 1, 2]);
  });

  it("divides the times by the speed", () => {
    expect(speedUp([spin([0, 2], [0, 1])], 2)[0].times).toEqual([0, 1]);
  });
});

describe("joining parts", () => {
  it("plays them back to back with a blend gap, a reversed part backwards", () => {
    const [joined] = joinParts(
      [
        { channels: [spin([0, 1], [0, 1])], reverse: false },
        { channels: [spin([0, 2], [5, 7])], reverse: true },
      ],
      "test",
      0.5,
    );
    expect(joined.times).toEqual([0, 1, 1.5, 3.5]);
    expect(joined.values).toEqual([0, 1, 7, 5]);
  });

  it("refuses parts that animate different bones", () => {
    const other = { ...spin([0, 1], [0, 1]), bone: "mixamorig:Head" };
    expect(() => joinParts([{ channels: [spin([0, 1], [0, 1])] }, { channels: [other] }], "test")).toThrow();
  });
});

describe("sampling and pinning", () => {
  it("interpolates linearly and holds the ends", () => {
    const channel = spin([0, 2], [0, 4]);
    expect(sampleChannel(channel, 1)).toEqual([2]);
    expect(sampleChannel(channel, -1)).toEqual([0]);
    expect(sampleChannel(channel, 5)).toEqual([4]);
  });

  it("pins the hips over the first spot but for the kept share of travel", () => {
    const positions = new Float32Array([0, 1, 0, 10, 1, 20]);
    pinHorizontally(positions, 0.4);
    expect(Array.from(positions)).toEqual([0, 1, 0, 4, 1, 8]);
  });
});

describe("softened", () => {
  const times = Array.from({ length: 41 }, (_, index) => index / 20);
  const turn = (angle) => [0, Math.sin(angle / 2), 0, Math.cos(angle / 2)];
  const arm = (values) => ({ ...spin(times, values), bone: "mixamorig:LeftArm", size: 4 });

  it("eases a sudden swing, and keeps every rotation a rotation", () => {
    const [channel] = softened([arm(times.flatMap((time) => turn(time < 1 ? 0 : 1)))]);
    const steps = times.slice(1).map((_, index) => channel.values[(index + 1) * 4 + 1] - channel.values[index * 4 + 1]);
    expect(Math.max(...steps)).toBeLessThan(0.1);
    for (let frame = 0; frame < times.length; frame++) {
      expect(Math.hypot(...channel.values.slice(frame * 4, frame * 4 + 4))).toBeCloseTo(1);
    }
  });

  it("holds a still pose, even with its quaternion's sign flipping", () => {
    const [channel] = softened([arm(times.flatMap((_, index) => turn(0.8).map((v) => (index % 2 ? -v : v))))]);
    expect(Math.abs(channel.values[1])).toBeCloseTo(Math.sin(0.4));
    expect(Math.abs(channel.values[21 * 4 + 3])).toBeCloseTo(Math.cos(0.4));
  });
});

describe("a clip without fingers", () => {
  const finger = (values) => ({ ...spin([0, 1], values), bone: "mixamorig:LeftHandIndex1", size: 4 });
  it("holds them as they hang at rest, through the whole clip, and leaves the ones it moves", () => {
    const relaxed = [finger([0, 0, 0.1, 1, 0, 0, 0.3, 1]), spin([0], [0])];
    const [, held] = withFingers([spin([0, 2], [1, 2])], relaxed);
    expect(held).toMatchObject({ bone: "mixamorig:LeftHandIndex1", times: [0, 2] });
    expect(held.values.slice(0, 4)).toEqual([0, 0, 0.1, 1]);
    const own = [finger([0, 0, 0, 1, 0, 0, 0, 1])];
    expect(withFingers(own, relaxed)).toEqual(own);
  });
});

describe("a hand that holds something", () => {
  it("stays closed round it through a clip that opens it, the other hand free", () => {
    const joint = (bone, times, values) => ({ ...spin(times, values), bone, size: 4 });
    const open = [0, 0, 0, 1, 0, 0, 0, 1];
    const [left, right] = ["mixamorig:LeftHandIndex1", "mixamorig:RightHandIndex1"];
    const clip = [joint(left, [0, 2], open), joint(right, [0, 2], open)];
    const held = withGrip(clip, [
      joint(left, [0, 1], [1, 0, 0, 0, 0, 0, 0, 1]),
      joint(right, [0, 1], [1, 0, 0, 0, 0, 0, 0, 1]),
    ]);
    expect(held.map(({ bone }) => bone)).toEqual([left, right]);
    expect(held[0].values).toEqual(open);
    expect(held[1].times).toEqual([0, 2]);
    expect(held[1].values.slice(0, 4)).toEqual([1, 0, 0, 0]);
  });
});
