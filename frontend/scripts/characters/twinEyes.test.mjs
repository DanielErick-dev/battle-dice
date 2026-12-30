import { Document } from "@gltf-transform/core";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { sharesAt, strength, twinEyes } from "./twinEyes.mjs";

describe("sharesAt", () => {
  const corners = [
    [0, 0],
    [4, 0],
    [0, 4],
  ];
  it("weighs the corners, going negative outside", () => {
    expect(sharesAt(corners, [1, 1])).toEqual([0.5, 0.25, 0.25]);
    expect(Math.min(...sharesAt(corners, [5, 5]))).toBeLessThan(0);
    expect(
      sharesAt(
        [
          [0, 0],
          [1, 1],
          [2, 2],
        ],
        [1, 1],
      ),
    ).toBeNull();
  });
});

describe("strength", () => {
  it("is full in the middle and gone at the rim", () => {
    expect([strength(0), strength(0.7), strength(1), strength(2)]).toEqual([1, 1, 0, 0]);
  });
});

describe("twinEyes", () => {
  it("paints the good side's eye mirrored on the other, and leaves the good one alone", async () => {
    // A flat face 1 tall and 2 wide, painted red on its left half and blue on its right.
    const document = new Document();
    const buffer = document.createBuffer();
    const data = (type, array) => document.createAccessor().setType(type).setArray(array).setBuffer(buffer);
    const [size, half] = [32, 16];
    const pixels = Buffer.alloc(size * size * 3);
    for (let at = 0; at < size * size; at++) pixels[at * 3 + (at % size < half ? 0 : 2)] = 255;
    const png = await sharp(pixels, { raw: { width: size, height: size, channels: 3 } })
      .png()
      .toBuffer();
    const texture = document.createTexture().setImage(new Uint8Array(png)).setMimeType("image/png");
    const quad = (left) => [left, 0, 1, left + 1, 0, 1, left + 1, 1, 1, left, 1, 1];
    const primitive = document
      .createPrimitive()
      .setAttribute("POSITION", data("VEC3", new Float32Array([...quad(-1), ...quad(0)])))
      .setAttribute(
        "TEXCOORD_0",
        data("VEC2", new Float32Array([0, 1, 0.5, 1, 0.5, 0, 0, 0, 0.5, 1, 1, 1, 1, 0, 0.5, 0])),
      )
      .setIndices(data("SCALAR", new Uint16Array([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7])))
      .setMaterial(document.createMaterial().setBaseColorTexture(texture));
    document.createMesh().addPrimitive(primitive);
    await twinEyes({ good: -1, x: 0.5, y: 0.5, reach: 0.3 })(document);
    const after = await sharp(texture.getImage()).raw().toBuffer();
    const at = (column) => [...after.subarray((half * size + column) * 3, (half * size + column) * 3 + 3)];
    expect(at(24)).toEqual([255, 0, 0]);
    expect(at(8)).toEqual([255, 0, 0]);
    expect(at(30)).toEqual([0, 0, 255]);
  });
});
