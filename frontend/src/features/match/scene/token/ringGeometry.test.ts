import { describe, expect, it } from "vitest";
import { softRing } from "./ringGeometry";

describe("the ring at a player's feet", () => {
  const ring = softRing();

  it("is clear at both rims and solid between them", () => {
    const color = ring.getAttribute("color");
    expect([0, 1, 2, 3].map((row) => color.getW(row))).toEqual([0, 1, 1, 0]);
  });

  it("faces up once laid flat", () => {
    ring.computeVertexNormals();
    const normal = ring.getAttribute("normal");
    for (let index = 0; index < normal.count; index++) expect(normal.getZ(index)).toBeCloseTo(1);
  });
});
