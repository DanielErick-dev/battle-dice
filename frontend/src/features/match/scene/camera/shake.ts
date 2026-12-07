/** Camera shake from trauma (see CameraRig): squared so small knocks stay subtle and big ones jolt. */
import { SHAKE_AMPLITUDE, TRAUMA_DECAY } from "./rigTuning";

/** Trauma left after `delta` seconds: it drains linearly, so a full knock is over in under a second. */
export function decayTrauma(trauma: number, delta: number): number {
  return Math.max(0, trauma - delta * TRAUMA_DECAY);
}

/** The camera's offset at `now` for this much trauma; `scale` turns it down (cheap rung) or off (reduced motion). */
export function shakeOffset(now: number, trauma: number, scale: number): [number, number, number] {
  const shake = Math.min(1, trauma) ** 2 * SHAKE_AMPLITUDE * scale;
  if (shake === 0) return [0, 0, 0];
  return [Math.sin(now * 47) * shake, Math.sin(now * 39 + 1.3) * shake * 0.6, Math.sin(now * 53 + 2.1) * shake];
}
