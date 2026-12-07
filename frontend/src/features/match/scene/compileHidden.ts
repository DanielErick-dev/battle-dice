import type { Camera, Object3D, Scene, WebGLRenderer } from "three";

/** compileAsync, hidden parts included: pooled effects and Susanoo-like parts wait hidden, and the compile skips those. */
export function compileWithHidden(gl: WebGLRenderer, root: Object3D, camera: Camera, scene?: Scene): Promise<unknown> {
  const hidden: Object3D[] = [];
  root.traverse((node) => {
    if (!node.visible) hidden.push(node);
  });
  for (const node of hidden) node.visible = true;
  const compiled = gl.compileAsync(root, camera, scene ?? null);
  for (const node of hidden) node.visible = false;
  return compiled;
}
