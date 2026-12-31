import type { WebGLRenderer } from "three";
import { expect, it, vi } from "vitest";
import { addLightOnly } from "./clearGlow";

it("keeps additive glows from darkening the page, and leaves every other blending alone", () => {
  const blendFuncSeparate = vi.fn();
  const gl = { ZERO: 0, ONE: 1, SRC_ALPHA: 770, ONE_MINUS_SRC_ALPHA: 771, blendFuncSeparate };
  addLightOnly({ getContext: () => gl } as unknown as WebGLRenderer);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ONE, gl.ONE);
  expect(blendFuncSeparate).toHaveBeenLastCalledWith(770, 1, 0, 1);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  expect(blendFuncSeparate).toHaveBeenLastCalledWith(770, 771, 1, 771);
});
