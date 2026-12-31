import { describe, expect, it } from "vitest";
import { Bone, BufferGeometry, Group, Quaternion, Skeleton, SkinnedMesh, Vector3 } from "three";
import { readBone, unbindTurn } from "./bindTurn";

const X = new Vector3(1, 0, 0);

/** A figure standing off the origin, its spine bound already leaning. */
function figure() {
  const [root, spine, skin] = [new Group(), new Bone(), new SkinnedMesh(new BufferGeometry())];
  spine.position.set(0, 1, 0);
  spine.rotation.x = 0.4;
  root.add(spine, skin);
  root.updateMatrixWorld(true);
  skin.bind(new Skeleton([spine]));
  root.position.set(5, 0, 2);
  root.rotation.y = 1;
  return { root, spine };
}

describe("a bone read against its bind pose", () => {
  it("has not turned while it stands as it was bound, however it leans there", () => {
    const { root, spine } = figure();
    const [place, turn] = [new Vector3(), new Quaternion()];
    readBone(root, spine, unbindTurn(root, spine), place, turn);
    expect(turn.angleTo(new Quaternion())).toBeCloseTo(0);
    expect(place.distanceTo(new Vector3(0, 1, 0))).toBeCloseTo(0);
  });

  it("turns by as much as the clip turned it, half a somersault included", () => {
    const { root, spine } = figure();
    const unbind = unbindTurn(root, spine);
    spine.rotation.x += Math.PI / 2;
    const [place, turn] = [new Vector3(), new Quaternion()];
    readBone(root, spine, unbind, place, turn);
    expect(turn.angleTo(new Quaternion().setFromAxisAngle(X, Math.PI / 2))).toBeCloseTo(0);
  });
});
