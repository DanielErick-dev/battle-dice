import { Matrix4, Quaternion, Vector3, type Object3D, type SkinnedMesh } from "three";

/** The turn that takes `bone` out of its bind pose, read off the skin that binds it. */
export function unbindTurn(figure: Object3D, bone: Object3D): Quaternion {
  const unbind = new Quaternion();
  figure.traverse((node) => {
    const skin = node as SkinnedMesh;
    const index = skin.isSkinnedMesh ? skin.skeleton.bones.indexOf(bone as never) : -1;
    const inverse = index < 0 ? undefined : skin.skeleton.boneInverses[index];
    if (!inverse) return;
    inverse.clone().invert().decompose(new Vector3(), unbind, new Vector3());
    unbind.invert();
  });
  return unbind;
}

const scratch = { matrix: new Matrix4(), size: new Vector3() };

/** Where `bone` is in the figure's space (`place`) and how far it has turned from its bind pose (`turn`). */
export function readBone(figure: Object3D, bone: Object3D, unbind: Quaternion, place: Vector3, turn: Quaternion): void {
  bone.updateWorldMatrix(true, false);
  scratch.matrix.copy(figure.matrixWorld).invert().multiply(bone.matrixWorld);
  scratch.matrix.decompose(place, turn, scratch.size);
  turn.multiply(unbind);
}
