import { LuminanceMaterial } from "postprocessing";
import { expect, it } from "vitest";
import { guardBloom } from "./bloomGuard";

it("still finds where the library's shader reads the picture, and guards it once", () => {
  const material = new LuminanceMaterial(true);
  guardBloom(material);
  const guarded = material.fragmentShader;
  expect(guarded).toContain("lessThan(abs(texel.rgb)");
  guardBloom(material);
  expect(material.fragmentShader).toBe(guarded);
});
