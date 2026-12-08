import { describe, expect, it } from "vitest";
import { joinParts, parsePart, pinHorizontally, sampleChannel, speedUp, trimEnd, trimStart } from "./channels.mjs";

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
