import { describe, expect, it } from "vitest";
import { BufferGeometry, Float32BufferAttribute } from "three";
import { matchAttributes } from "./lod";

describe("a far stand-in's attributes", () => {
  it("match the full geometry's, so both share one shader program", () => {
    const high = new BufferGeometry();
    high.setAttribute("position", new Float32BufferAttribute(new Array(9).fill(0), 3));
    high.setAttribute("uv", new Float32BufferAttribute(new Array(6).fill(0), 2));
    high.setAttribute("color", new Float32BufferAttribute(new Array(12).fill(0.5), 4));
    const low = new BufferGeometry();
    low.setAttribute("position", new Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0], 3));
    low.setAttribute("color", new Float32BufferAttribute(new Array(12).fill(0.2), 3));
    low.setAttribute("uv1", new Float32BufferAttribute(new Array(8).fill(0), 2));
    matchAttributes(high, low);
    expect(Object.keys(low.attributes).sort()).toEqual(["color", "position", "uv"]);
    expect(low.getAttribute("uv").count).toBe(4);
    expect(low.getAttribute("color").itemSize).toBe(4);
    expect(low.getAttribute("color").getX(0)).toBeCloseTo(0.2);
    expect(low.getAttribute("color").getW(0)).toBe(1);
  });
});
