import { afterEach, describe, expect, it } from "vitest";
import { lampsByWater, MAX_OBSTACLES, setWaterFeatures, waterFeatures } from "./waterFeatures";

afterEach(() => setWaterFeatures([], []));

describe("what the water reflects and breaks round", () => {
  it("keeps only the lamps near the water, nearest first", () => {
    const lamps = [
      { id: "far", d: 9 },
      { id: "near", d: 1 },
      { id: "mid", d: 4 },
    ];
    expect(lampsByWater(lamps, (lamp) => lamp.d, 5).map(({ id }) => id)).toEqual(["near", "mid"]);
  });

  it("never passes the shader more obstacles than it holds", () => {
    const many = Array.from({ length: MAX_OBSTACLES + 5 }, (_, index) => ({ x: index, z: 0, radius: 0.3 }));
    setWaterFeatures(many, [[1, 2, 3]]);
    expect(waterFeatures.uObstacleCount.value).toBe(MAX_OBSTACLES);
    expect(waterFeatures.uWaterLampCount.value).toBe(1);
    expect(waterFeatures.uWaterLamps.value[0]?.toArray()).toEqual([1, 2, 3, 0]);
  });
});
