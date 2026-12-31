import { AnimationClip, Quaternion } from "three";

/** Share of the way back to how the head stood as the clip began. */
const HELD = 0.6;
const NECK = /(Neck|Head)\.quaternion$/;

/**
 * The hit, with the neck held stiffer: as recorded, the head hangs so low over the chest that whoever looks from the
 * front sees a body without one.
 */
export function steadyNeck(hit: AnimationClip): AnimationClip {
  const [start, now] = [new Quaternion(), new Quaternion()];
  const tracks = hit.tracks.map((track) => {
    if (!NECK.test(track.name)) return track;
    const steady = track.clone();
    start.fromArray(steady.values, 0);
    for (let at = 0; at < steady.values.length; at += 4)
      now.fromArray(steady.values, at).slerp(start, HELD).toArray(steady.values, at);
    return steady;
  });
  return new AnimationClip(hit.name, hit.duration, tracks);
}
