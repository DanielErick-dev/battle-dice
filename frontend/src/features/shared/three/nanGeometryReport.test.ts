import { describe, expect, it } from "vitest";
import { BufferAttribute, InterleavedBuffer, InterleavedBufferAttribute } from "three";
import { firstNanVertex } from "./nanGeometryReport";

describe("first NaN vertex", () => {
  it("counts vertices, not array values", () => {
    const position = new BufferAttribute(new Float32Array([0, 0, 0, 1, 1, 1, 2, Number.NaN, 2]), 3);
    expect(firstNanVertex(position)).toBe(2);
  });

  it("reads only the position out of an interleaved buffer", () => {
    // Each vertex: x, y, z, then a uv whose NaN must not count.
    const buffer = new InterleavedBuffer(
      new Float32Array([0, 0, 0, Number.NaN, 0, 1, 1, 1, 0, 0, 2, 2, Number.NaN, 0, 0]),
      5,
    );
    expect(firstNanVertex(new InterleavedBufferAttribute(buffer, 3, 0))).toBe(2);
  });

  it("is -1 when every vertex is a number", () => {
    expect(firstNanVertex(new BufferAttribute(new Float32Array([0, 1, 2]), 3))).toBe(-1);
  });
});
