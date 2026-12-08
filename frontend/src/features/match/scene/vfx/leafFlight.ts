import type { Vector3 } from "three";

/** World units per second squared; the leaf only feels a share of it, the air holding it up. */
const LEAF_GRAVITY = 2.4;

/** Where a kicked leaf is `seconds` after leaving the ground: thrown up and out, then see-sawing down. */
export function leafFlight(velocity: Vector3, seconds: number, out: Vector3): Vector3 {
  // Air drag: the throw is spent quickly and the leaf drifts down slowly.
  const spent = (1 - Math.exp(-seconds * 3)) / 3;
  const fall = Math.max(-0.02, velocity.y * spent - 0.5 * LEAF_GRAVITY * 0.35 * seconds * seconds);
  const swing = Math.sin(seconds * 9) * 0.06 * Math.min(1, seconds * 2);
  return out.set(velocity.x * spent + swing, fall, velocity.z * spent);
}
