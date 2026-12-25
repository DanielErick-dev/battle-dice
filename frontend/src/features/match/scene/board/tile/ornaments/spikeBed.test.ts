import { describe, expect, it } from "vitest";
import { seededRandom } from "@/game/domain/core/random";
import { TILE_SIZE } from "@/features/shared/board/boardLayout";
import { spikeBed, spikeRubble, spikeSpots } from "./spikeBed";

describe("the bed of spikes", () => {
  it("scatters them over the tile, apart from one another and from whoever stands in the middle", () => {
    const spots = spikeSpots(seededRandom(31));
    expect(spots.length).toBeGreaterThan(8);
    spots.forEach(({ x, z, radius }, index) => {
      expect(Math.hypot(x, z) - radius).toBeGreaterThan(0.2);
      expect(Math.hypot(x, z)).toBeLessThan(TILE_SIZE / 2);
      for (const other of spots.slice(index + 1))
        expect(Math.hypot(other.x - x, other.z - z)).toBeGreaterThan(other.radius + radius);
    });
  });

  it("goes under the ground far enough to rise without coming out, and lays the rubble on it", () => {
    const [spikes, rubble] = [spikeBed(), spikeRubble()];
    spikes.computeBoundingBox();
    rubble.computeBoundingBox();
    expect(spikes.boundingBox!.min.y).toBeLessThan(-0.25);
    expect(spikes.boundingBox!.max.y).toBeGreaterThan(0.45);
    expect(rubble.boundingBox!.max.y).toBeLessThan(0.12);
  });
});
