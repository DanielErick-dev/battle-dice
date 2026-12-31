"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import { LatheGeometry, Quaternion, Vector2, Vector3, type Group, type Object3D, type Sprite } from "three";
import type { Acting } from "../core/acting";
import { findBone } from "../core/bones";
import { useFist } from "../core/fist";
import { placeInWorld } from "../core/worldPlacement";
import { ADDITIVE } from "../shared/additive";
import { useDisposable } from "../shared/disposal";
import { useSoftDisc } from "../shared/softDisc";
import { coinAt, coinGlint, type CoinBeats } from "./coinToss";

/** Shares of his height: the coin's radius, how high it's tossed, and how far off the fingers it lies. */
const RADIUS = 0.017;
const TOSS = 0.3;
const ON_THUMB = 0.034;
const ON_PALM = 0.024;
const SPINS = 5;
/** A raised rim round a sunken face, over and under. */
const PROFILE = [
  [0, 0.05],
  [0.78, 0.05],
  [0.84, 0.11],
  [0.98, 0.11],
  [1, 0.08],
  [1, -0.08],
  [0.98, -0.11],
  [0.84, -0.11],
  [0.78, -0.05],
  [0, -0.05],
].map(([x, y]) => new Vector2(x, y));
const UP = new Vector3(0, 1, 0);

/** The gold coin of his gesture: off his thumb, turning in the air, snatched and shown on his open palm. */
export function GoldCoin({
  figure,
  size,
  beats,
  acting,
}: {
  figure: Object3D;
  size: number;
  beats: CoinBeats;
  acting: RefObject<Acting | null>;
}) {
  const root = useRef<Group>(null);
  const coin = useRef<Group>(null);
  const glint = useRef<Sprite>(null);
  const disc = useSoftDisc();
  const geometry = useDisposable(useMemo(() => new LatheGeometry(PROFILE, 40).toNonIndexed(), []));
  const hand = useMemo(() => findBone(figure, "RightHand"), [figure]);
  const readFist = useFist(figure);
  const scratch = useMemo(
    () => ({
      at: new Vector3(),
      from: new Vector3(),
      axis: new Vector3(),
      side: new Vector3(),
      facing: new Quaternion(),
      turn: new Quaternion(),
      spin: new Quaternion(),
    }),
    [],
  );

  useFrame(() => {
    const [group, node] = [root.current, coin.current];
    if (!group || !node) return;
    const now = acting.current;
    const where = coinAt(beats, now?.clip === "signature" ? now.seconds : -1);
    const fist = where && readFist();
    group.visible = fist !== null && hand !== null;
    if (!where || !fist || !hand) return;
    const { at, from, axis, side, facing, turn, spin } = scratch;
    hand.localToWorld(at.copy(fist.grip));
    if (where.kind === "palm") {
      axis.copy(fist.palm).transformDirection(hand.matrixWorld);
      at.addScaledVector(axis, ON_PALM * size);
      // Propped up on his fingers, its face to whoever watches.
      axis.add(figure.getWorldDirection(side)).normalize();
    } else {
      at.addScaledVector(UP, ON_THUMB * size);
      axis.copy(UP);
    }
    if (where.kind === "thumb") from.copy(at);
    if (where.kind === "air") {
      at.lerpVectors(from, at, where.way);
      at.addScaledVector(UP, TOSS * 4 * where.way * (1 - where.way) * size);
    }
    turn.setFromUnitVectors(UP, axis);
    if (where.kind === "air") {
      side.set(1, 0, 0).applyQuaternion(figure.getWorldQuaternion(facing));
      turn.premultiply(spin.setFromAxisAngle(side, where.way * SPINS * Math.PI * 2));
    }
    placeInWorld(node, group, at, RADIUS * size * where.grown, turn);
    if (glint.current) {
      const shine = coinGlint(beats, now?.seconds ?? 0);
      glint.current.material.opacity = shine;
      glint.current.scale.setScalar(2 + shine * 5);
    }
  });

  return (
    <group ref={root} visible={false}>
      <group ref={coin}>
        <mesh geometry={geometry} castShadow>
          <meshStandardMaterial color="#ffc24a" metalness={0.75} roughness={0.28} emissive="#7a4a08" />
        </mesh>
        <sprite ref={glint}>
          <spriteMaterial {...ADDITIVE} map={disc} color="#ffe9a8" />
        </sprite>
      </group>
    </group>
  );
}
