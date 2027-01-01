import { Matrix4, Quaternion, Vector3 } from "three";

/** A drop, then bounces losing height; durations in seconds. */
const BOUNCES = [
  { duration: 0.42, height: 0 },
  { duration: 0.36, height: 0.55 },
  { duration: 0.22, height: 0.18 },
  { duration: 0.12, height: 0.05 },
] as const;
/** Hop height that would hit as hard as the initial drop, to scale impact strength. */
const DROP_HEIGHT_EQUIVALENT = 0.8;
export const THROW_SECONDS = BOUNCES.reduce((sum, bounce) => sum + bounce.duration, 0);
/** How long the die rests showing its value before shrinking away. */
const REST_SECONDS = 2.2;
const VANISH_SECONDS = 0.3;
const UP = new Vector3(0, 1, 0);

/** Standard die: opposite faces add up to 7. `u`/`v` orient the pip grid on the face. */
export const FACES: Record<number, { normal: Vector3; u: Vector3; v: Vector3 }> = {
  1: {
    normal: new Vector3(0, 1, 0),
    u: new Vector3(1, 0, 0),
    v: new Vector3(0, 0, -1),
  },
  6: {
    normal: new Vector3(0, -1, 0),
    u: new Vector3(1, 0, 0),
    v: new Vector3(0, 0, 1),
  },
  2: {
    normal: new Vector3(1, 0, 0),
    u: new Vector3(0, 0, -1),
    v: new Vector3(0, 1, 0),
  },
  5: {
    normal: new Vector3(-1, 0, 0),
    u: new Vector3(0, 0, 1),
    v: new Vector3(0, 1, 0),
  },
  3: {
    normal: new Vector3(0, 0, 1),
    u: new Vector3(1, 0, 0),
    v: new Vector3(0, 1, 0),
  },
  4: {
    normal: new Vector3(0, 0, -1),
    u: new Vector3(-1, 0, 0),
    v: new Vector3(0, 1, 0),
  },
};

/** Orientation that leaves `value` facing up, turned `yaw` radians around the vertical. */
export function restingRotation(value: number, yaw: number): Quaternion {
  const turn = new Quaternion().setFromAxisAngle(UP, yaw);
  const face = FACES[value];
  return face ? turn.multiply(new Quaternion().setFromUnitVectors(face.normal, UP)) : turn;
}

const basis = new Matrix4();
const shown = new Quaternion();

/** Turns the die so `value`, upright, looks the way `facing` does (a camera's own orientation: it looks back at it). */
export function facingRotation(value: number, facing: Quaternion, out: Quaternion): Quaternion {
  const face = FACES[value];
  if (!face) return out.copy(facing);
  shown.setFromRotationMatrix(basis.makeBasis(face.u, face.v, face.normal)).invert();
  return out.copy(facing).multiply(shown);
}

/** Which bounce segment `elapsed` falls in (0 = the drop, past the end = resting) and how far into it. */
export function bounceAt(elapsed: number): { bounce: number; local: number } {
  let start = 0;
  for (let i = 0; i < BOUNCES.length; i++) {
    const duration = BOUNCES[i]?.duration ?? 0;
    if (elapsed < start + duration) return { bounce: i, local: (elapsed - start) / duration };
    start += duration;
  }
  return { bounce: BOUNCES.length, local: 0 };
}

/** Height above the rest position: a falling drop first, then parabolic hops. */
export function heightAt(bounce: number, local: number, dropHeight: number): number {
  if (bounce === 0) return dropHeight * (1 - local * local);
  if (bounce >= BOUNCES.length) return 0;
  return 4 * (BOUNCES[bounce]?.height ?? 0) * local * (1 - local);
}

/** How hard the die hits as bounce segment `bounce` begins: the drop hardest, then each hop by its height. */
export function impactStrength(bounce: number): number {
  return bounce === 1 ? 1 : (BOUNCES[bounce - 1]?.height ?? 0) / DROP_HEIGHT_EQUIVALENT;
}

/** How far the resting die has shrunk away, from 0 (whole) to 1 (gone). */
export function vanishAt(elapsed: number): number {
  return Math.min(1, Math.max(0, (elapsed - THROW_SECONDS - REST_SECONDS) / VANISH_SECONDS));
}
