import { describe, expect, it } from "vitest";
import { bakeSeabed } from "./seabed";
import { islandShape } from "./terrain";

describe("the seabed under the sea", () => {
  const trail: [number, number, number][] = Array.from({ length: 30 }, (_, index) => [
    index * 1.2 - 18,
    0,
    index * 0.4,
  ]);
  const seabed = bakeSeabed(islandShape(trail), 48);

  it("is dry over the island's middle and deep out at its edge", () => {
    const middle = seabed.depths[24 * 48 + 24];
    const corner = seabed.depths[0];
    expect(middle).toBe(0);
    expect(corner).toBeGreaterThan(200);
  });

  it("covers the island's ground", () => {
    expect(seabed.depths).toHaveLength(48 * 48);
    expect(seabed.bounds[2]).toBeGreaterThan(0);
  });
});
