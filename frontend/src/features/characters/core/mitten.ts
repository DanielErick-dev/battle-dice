import { useMemo } from "react";
import { Vector3, type Object3D } from "three";
import { findBone } from "./bones";

/** How far the fingers' two joints and the thumb turn on a fist closed all the way (radians). */
const FIST = [1.15, 1.45, 0.85] as const;
/** A hand doing nothing is never flat: how closed it hangs. */
const AT_REST = 0.2;

/** A hand whose fingers bend together (scripts/characters/mittens.mjs): no clip moves them, the game does. */
export interface Mitten {
  /** Closes it: 0 hanging at rest, 1 a fist. */
  close: (amount: number) => void;
  /** Into `out` (world): `ahead` of the knuckles along the open hand and `deep` out of its palm, in the hand's own lengths. */
  palmAt: (out: Vector3, ahead: number, deep: number) => Vector3;
}

/** The ways an open hand's fingers and palm point, in its bone's frame, read off its joints: each rig turns it its own way. */
export function mittenFrame(knuckles: Vector3, middle: Vector3, thumb: Vector3, side: "Left" | "Right") {
  const fingers = middle.clone().normalize();
  const front = thumb.clone().sub(knuckles);
  front.addScaledVector(fingers, -front.dot(fingers)).normalize();
  const palm = new Vector3().crossVectors(front, fingers).multiplyScalar(side === "Right" ? 1 : -1);
  return {
    fingers,
    palm,
    /** Turning about these brings the fingers, and the thumb, over the palm. */
    curl: new Vector3().crossVectors(fingers, palm),
    thumbCurl: new Vector3().crossVectors(front, palm),
  };
}

/** Null on a rig that has none. */
export function useMitten(figure: Object3D, side: "Left" | "Right"): Mitten | null {
  return useMemo(() => {
    const [hand, first, second, thumb] = [
      findBone(figure, `${side}Hand`),
      findBone(figure, `${side}Fingers_0`),
      findBone(figure, `${side}Fingers_1`),
      findBone(figure, `${side}Thumb`),
    ];
    if (!hand || !first || !second || !thumb) return null;
    const { fingers, palm, curl, thumbCurl } = mittenFrame(first.position, second.position, thumb.position, side);
    const length = first.position.length();
    return {
      close(amount) {
        const closed = AT_REST + (1 - AT_REST) * amount;
        first.quaternion.setFromAxisAngle(curl, FIST[0] * closed);
        second.quaternion.setFromAxisAngle(curl, FIST[1] * closed);
        thumb.quaternion.setFromAxisAngle(thumbCurl, FIST[2] * closed);
      },
      palmAt: (out, ahead, deep) =>
        hand.localToWorld(
          out
            .copy(first.position)
            .addScaledVector(fingers, ahead * length)
            .addScaledVector(palm, deep * length),
        ),
    };
  }, [figure, side]);
}
