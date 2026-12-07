/** Whether this browser can draw the 3D board at all (WebGL 2, which three.js needs). */
export function hasWebGL(): boolean {
  if (typeof document === "undefined") return true;
  try {
    return document.createElement("canvas").getContext("webgl2") !== null;
  } catch {
    return false;
  }
}
