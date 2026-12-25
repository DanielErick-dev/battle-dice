"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import { Quaternion, type Object3D } from "three";
import { jitter } from "@/features/characters/shared/hash";
import { rigBone, turnInFigure, X, Y, type RigBone } from "@/features/shared/three/rig";
import type { CampSpot } from "./layout";
import { FIRE } from "./layout";
import { lookAt } from "./moods";

/** The neck takes part of the turn, and the chest a little, so the head doesn't swivel like an owl's. */
const SHARES = [
  ["mixamorigSpine2", 0.15],
  ["mixamorigNeck", 0.35],
  ["mixamorigHead", 0.5],
] as const;
/** How quickly the head catches up with the eyes, and seconds between glances. */
const FOLLOW = 3.5;
const GLANCE = { least: 2.2, more: 4.5 };
const [CAMERA_EYES, FACE_HEIGHT, FLAMES_HEIGHT] = [1.6, 1.5, 0.6];

type Point = readonly [number, number, number];

/** Turns someone's head: to the flames, to who's beside them, out of the picture. Mount after the model, whose clips it adds to. */
export function Gaze({
  figure,
  spot,
  neighbour,
  level,
  talking,
}: {
  figure: Object3D;
  spot: CampSpot;
  neighbour: CampSpot | null;
  /** How much of the look shows (0 while a gesture owns the head), read every frame. */
  level: RefObject<number>;
  /** Looks at their neighbour, whatever the glances say. */
  talking: RefObject<boolean>;
}) {
  const bones = useMemo(
    () =>
      SHARES.flatMap(([name, share]) => {
        const bone = rigBone(figure, name);
        return bone ? [{ ...bone, share, set: new Quaternion(), base: new Quaternion(), touched: false }] : [];
      }),
    [figure],
  );
  const now = useRef({ yaw: 0, pitch: 0, shown: 0, until: 0, glance: 0 });
  useFrame(({ clock }, delta) => {
    const state = now.current;
    if (clock.elapsedTime > state.until) {
      state.glance++;
      state.until = clock.elapsedTime + GLANCE.least + jitter(state.glance, spot.x) * GLANCE.more;
    }
    const pick = jitter(state.glance, spot.x + 5);
    const face: Point | null = neighbour && [neighbour.x, FACE_HEIGHT, neighbour.z];
    const target: Point =
      face && (talking.current || pick < 0.25)
        ? face
        : pick < 0.7
          ? [FIRE.x, FLAMES_HEIGHT, FIRE.z]
          : [spot.x * (pick < 0.85 ? 0.2 : 1.6), CAMERA_EYES, 7];
    const wanted = lookAt(spot, target);
    const step = 1 - Math.exp(-FOLLOW * delta);
    state.yaw += (wanted.yaw - state.yaw) * step;
    state.pitch += (wanted.pitch - state.pitch) * step;
    state.shown += (level.current - state.shown) * step;
    for (const part of bones) turnFrom(figure, part, state.yaw * state.shown, state.pitch * state.shown);
  });
  return null;
}

interface Part extends RigBone {
  share: number;
  set: Quaternion;
  base: Quaternion;
  touched: boolean;
}

/** On top of the clip's own pose: the mixer leaves a bone alone while its track holds still, so our last turn is undone first. */
function turnFrom(figure: Object3D, part: Part, yaw: number, pitch: number): void {
  const { bone, set, base, share } = part;
  if (part.touched && bone.quaternion.equals(set)) bone.quaternion.copy(base);
  base.copy(bone.quaternion);
  turnInFigure(figure, part, X, pitch * share);
  turnInFigure(figure, part, Y, yaw * share);
  set.copy(bone.quaternion);
  part.touched = true;
  bone.updateMatrixWorld(true);
}
