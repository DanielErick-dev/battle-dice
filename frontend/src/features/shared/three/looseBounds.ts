import { SkinnedMesh, type Object3D } from "three";

/** How far past its rest pose an animated limb may reach, as a share of the mesh's own radius. */
const SLACK = 2.5;

/** Bounds a skinned mesh by its rest pose grown SLACK times: animated limbs stay inside, yet off-screen it's skipped. */
export function boundLoosely(node: Object3D, slack = SLACK): void {
  if (!(node instanceof SkinnedMesh)) return;
  const { geometry } = node;
  if (!geometry.boundingSphere) geometry.computeBoundingSphere();
  if (!geometry.boundingSphere) return;
  const sphere = geometry.boundingSphere.clone();
  sphere.radius *= slack;
  node.boundingSphere = sphere;
  node.frustumCulled = true;
}
