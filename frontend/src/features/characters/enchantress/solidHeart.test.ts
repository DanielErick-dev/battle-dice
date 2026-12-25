import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { solidHeart } from "./solidHeart";

describe("the solid heart", () => {
  const geometry = solidHeart();
  const position = geometry.getAttribute("position");

  it("is a heart one unit across with a real thickness", () => {
    geometry.computeBoundingBox();
    const size = geometry.boundingBox!.getSize(new Vector3());
    expect(size.x).toBeCloseTo(1, 0);
    expect(size.z).toBeCloseTo(0.6);
  });

  it("breaks off whole faces: a face's three corners share one shard", () => {
    const shard = geometry.getAttribute("aShard");
    const shards = new Set<string>();
    for (let first = 0; first < position.count; first += 3) {
      const corners = [0, 1, 2].map((index) =>
        new Vector3()
          .fromBufferAttribute(shard, first + index)
          .toArray()
          .join(),
      );
      expect(new Set(corners).size).toBe(1);
      shards.add(corners[0]!);
    }
    expect(shards.size).toBeGreaterThan(12);
  });
});
