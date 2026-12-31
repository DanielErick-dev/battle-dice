import { describe, expect, it } from "vitest";
import { Vector3 } from "three";
import { BLADE_LENGTH, bladeShape } from "./voidBlade";

describe("the void blade's shape", () => {
  const blade = bladeShape(0.034, 0.3);
  blade.computeBoundingBox();
  const size = blade.boundingBox!.getSize(new Vector3());

  it("is a flat blade as long as asked, starting at the hand", () => {
    expect(size.y).toBeCloseTo(BLADE_LENGTH);
    expect(blade.boundingBox!.min.y).toBe(0);
    expect(size.z).toBeLessThan(size.x * 0.35);
  });

  it("faces outwards all round", () => {
    const [position, index] = [blade.getAttribute("position"), blade.getIndex()!];
    const corner = (at: number) => new Vector3().fromBufferAttribute(position, index.getX(at));
    for (let at = 0; at < index.count; at += 3) {
      const [a, b, c] = [corner(at), corner(at + 1), corner(at + 2)];
      const out = b.clone().sub(a).cross(c.clone().sub(a));
      if (out.length() < 1e-9) continue;
      expect(out.dot(a.add(b).add(c).setY(0))).toBeGreaterThan(0);
    }
  });
});
