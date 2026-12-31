import { AnimationClip, Quaternion, QuaternionKeyframeTrack, Vector3 } from "three";
import { expect, it } from "vitest";
import { steadyNeck } from "./steadyNeck";

const SIDE = new Vector3(1, 0, 0);
const bowed = (angle: number) => new Quaternion().setFromAxisAngle(SIDE, angle).toArray();
const track = (bone: string) =>
  new QuaternionKeyframeTrack(`${bone}.quaternion`, [0, 1], [...bowed(0.1), ...bowed(1.1)]);

it("keeps a hit head from hanging over the chest, and the rest of the body as it was", () => {
  const hit = new AnimationClip("ouch", 1, [track("mixamorigHead"), track("mixamorigSpine")]);
  const [head, spine] = steadyNeck(hit).tracks;
  const turned = (values: ArrayLike<number>, key: number) =>
    new Quaternion().fromArray(values, key * 4).angleTo(new Quaternion());
  expect(turned(head!.values, 0)).toBeCloseTo(0.1);
  expect(turned(head!.values, 1)).toBeCloseTo(0.5);
  expect(turned(spine!.values, 1)).toBeCloseTo(1.1);
  // The recorded clip is shared by every figure: never changed.
  expect(turned(hit.tracks[0]!.values, 1)).toBeCloseTo(1.1);
});
