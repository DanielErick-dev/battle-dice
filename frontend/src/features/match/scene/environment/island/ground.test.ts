import { describe, expect, it } from "vitest";
import { Color } from "three";
import { coverWeights, faceColor, soilAt } from "./ground";
import { WATER_LEVEL } from "./terrain";

const flat = { x: 3, z: 7, height: 0.5, upright: 1 };
const luminance = (color: Color) => color.r + color.g + color.b;

describe("the island ground's colours", () => {
  it("bare a steep grassy slope down to stone", () => {
    const level = faceColor("grass", flat, new Color());
    const steep = faceColor("grass", { ...flat, upright: 0.5 }, new Color());
    expect(steep.g / luminance(steep)).toBeLessThan(level.g / luminance(level));
  });

  it("darken the sand the waves wash over", () => {
    const dry = faceColor("sand", { ...flat, height: WATER_LEVEL + 0.6 }, new Color());
    const wet = faceColor("sand", { ...flat, height: WATER_LEVEL + 0.02 }, new Color());
    expect(luminance(wet)).toBeLessThan(luminance(dry));
  });

  it("vary the grass from place to place", () => {
    const colours = new Set(
      Array.from({ length: 40 }, (_, index) =>
        faceColor("grass", { ...flat, x: index * 5 }, new Color()).getHexString(),
      ),
    );
    expect(colours.size).toBeGreaterThan(20);
  });
});

describe("the photographed surfaces on the island ground", () => {
  it("lay grass on the meadows, sand on the beach and earth on the banks", () => {
    expect(coverWeights("meadow", 1)).toEqual([1, 0, 0, 0, 0]);
    expect(coverWeights("sand", 1)).toEqual([0, 1, 0, 0, 0]);
    expect(coverWeights("bank", 1)).toEqual([0, 0, 1, 0, 0]);
    expect(coverWeights("rock", 0.3)).toEqual([0, 0, 0, 1, 0]);
    expect(coverWeights("snow", 1)).toEqual([0, 0, 0, 0, 1]);
    expect(coverWeights("paving", 1)).toEqual([0, 0, 0, 0, 0]);
  });

  it("wear the turf to earth in patches, never all of it, and leave other covers alone", () => {
    const spots = Array.from({ length: 400 }, (_, index) => soilAt("grass", index * 0.7, (index % 20) * 1.3));
    const worn = spots.filter((soil) => soil > 0.3).length / spots.length;
    expect(worn).toBeGreaterThan(0.1);
    expect(worn).toBeLessThan(0.6);
    expect(Math.max(...spots)).toBeLessThan(1);
    expect(soilAt("sand", 3, 7)).toBe(0);
    expect(coverWeights("grass", 1, 0.5)).toEqual([0.5, 0, 0.5, 0, 0]);
  });

  it("bare steep grass and earth down to rock", () => {
    expect(coverWeights("grass", 0.5)).toEqual([0, 0, 0, 1, 0]);
    expect(coverWeights("earth", 0.5)[2]).toBe(0);
  });
});
