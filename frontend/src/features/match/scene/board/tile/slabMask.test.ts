import { describe, expect, it } from "vitest";
import { createSlabMask } from "./slabMask";

describe("the walkway slab mask", () => {
  it("marks a tile apart and back, re-uploading only on a change", () => {
    const mask = createSlabMask(8);
    const version = mask.texture.version;
    mask.set(3, true);
    expect(mask.texture.image.data![3]).toBe(255);
    const afterSet = mask.texture.version;
    expect(afterSet).toBeGreaterThan(version);
    mask.set(3, true);
    expect(mask.texture.version).toBe(afterSet);
    mask.set(3, false);
    expect(mask.texture.image.data![3]).toBe(0);
  });

  it("ignores tiles outside the mask", () => {
    const mask = createSlabMask(4);
    mask.set(9, true);
    mask.set(-1, true);
    expect([...(mask.texture.image.data as Uint8Array)]).toEqual([0, 0, 0, 0]);
  });
});
