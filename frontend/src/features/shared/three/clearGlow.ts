import type { WebGLRenderer } from "three";

/**
 * On a see-through canvas an additive glow also makes the page behind it opaque, so the black round a flame shows as a
 * black box. With this it only adds light, as over an opaque scene. Call it once, from the canvas's `onCreated`.
 */
export function addLightOnly(renderer: WebGLRenderer): void {
  const gl = renderer.getContext();
  const blend = gl.blendFuncSeparate.bind(gl);
  gl.blendFuncSeparate = (from, to, fromAlpha, toAlpha) =>
    blend(from, to, to === gl.ONE ? gl.ZERO : fromAlpha, toAlpha);
}
