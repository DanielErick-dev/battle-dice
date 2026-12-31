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

  it("faces outwards everywhere, so no side of it is culled or lit from within", () => {
    const normal = geometry.getAttribute("normal");
    const at = new Vector3();
    const out = new Vector3();
    for (let index = 0; index < position.count; index++) {
      at.fromBufferAttribute(position, index);
      out.fromBufferAttribute(normal, index);
      expect(out.length()).toBeCloseTo(1, 3);
      if (Math.abs(at.z) > 0.05) expect(Math.sign(out.z)).toBe(Math.sign(at.z));
    }
  });
});
