"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Vector3, type Group } from "three";
import { useAge } from "@/features/shared/three/useAge";
import { SEAT_TOP } from "../accessories/chairs";
import { useCreatureRig } from "../core/creatureRig";
import { BeastShadow } from "../morwen/BeastShadow";
import { turned } from "../morwen/prowl";
import { approach, ramp, smoothstep } from "../shared/easing";
import { Puffs } from "../shared/puffs";
import { LIFT_SECONDS, LIFTED_AT } from "./deadTiming";
import { DEAD_EYES, DEAD_SCALE, DUST_DARK, DUST_LIT, IVORY, SOUL_LIGHT, WILD_EYES } from "./graveLook";
import { GraveBurst } from "./GraveBurst";

type ColossusClip = "idle" | "walk" | "rise" | "crumble";

/** Someone carried by a creature: where they sit, from where their own figure stands, and which way they face. */
export interface Mount {
  offset: Vector3;
  yaw: number;
  seated: boolean;
}

const RISE_SECONDS = 3;
const CRUMBLE_SECONDS = 1.9;
/** World units its walk clip covers in a second. */
const STRIDE = 2.1;
const STILL = 0.4;
/** It throws up dust under each fist and foot: this many puffs in the air at once, each for so long. */
const PUFFS = 14;
const PUFF_SECONDS = 0.9;
/** A fist or a foot falls this often at its own pace. */
const FOOTFALL_SECONDS = 0.38;
const step = new Vector3();
const seatAt = new Vector3();

interface ColossusProps {
  playerId: string;
  figures: ReadonlyMap<string, Vector3>;
  mounts: Map<string, Mount>;
  /** Which way it faces standing still. */
  heading: number;
  /** Just called: it builds itself under him; else it is already standing. */
  rising: boolean;
  falling: boolean;
}

/** The Bone Colossus: builds itself under the Necromancer, carries him on its shoulder and falls to pieces under him. */
export function Colossus({ playerId, figures, mounts, heading, rising, falling }: ColossusProps) {
  const rig = useCreatureRig<ColossusClip>("boneColossus", IVORY);
  const root = useRef<Group>(null);
  const born = useAge();
  const builds = useRef(rising);
  const fellAt = useRef<number | null>(null);
  const motion = useRef({ last: null as Vector3 | null, yaw: heading, pace: 0, untilStep: 0, left: 1, puff: 0 });
  const seat = useMemo(() => rig.model.getObjectByName("seat"), [rig]);
  const dust = useMemo(() => new Puffs(PUFFS, DUST_LIT, DUST_DARK), []);
  const puffs = useRef(Array.from({ length: PUFFS }, () => ({ at: new Vector3(), since: -Infinity })));
  useEffect(() => {
    mounts.set(playerId, { offset: new Vector3(), yaw: 0, seated: false });
    return () => void mounts.delete(playerId);
  }, [mounts, playerId]);
  useEffect(() => () => dust.dispose(), [dust]);

  useFrame(({ clock: { elapsedTime: now } }, frame) => {
    const node = root.current;
    const at = figures.get(playerId);
    if (!node || !at) return;
    const delta = Math.min(frame, 0.05);
    const life = builds.current ? born(now) : Infinity;
    const state = motion.current;
    if (falling) fellAt.current ??= now;
    const fallen = fellAt.current === null ? -1 : now - fellAt.current;

    state.last ??= at.clone();
    step.subVectors(at, state.last).setY(0);
    state.last.copy(at);
    state.pace = approach(state.pace, delta > 0 ? step.length() / delta : 0, 10, delta);
    const moving = state.pace > STILL && life > RISE_SECONDS;
    state.yaw = turned(state.yaw, moving ? Math.atan2(step.x, step.z) : heading, delta * (moving ? 8 : 3));

    if (fallen >= 0) rig.play("crumble", { once: true, fade: 0.05 });
    else if (life < RISE_SECONDS) rig.play("rise", { once: true, fade: 0 });
    else if (moving) rig.play("walk", { speed: Math.max(0.9, state.pace / (STRIDE * DEAD_SCALE)) });
    else rig.play("idle");
    rig.eyes(life < RISE_SECONDS ? WILD_EYES : DEAD_EYES, delta);
    rig.glow(SOUL_LIGHT, life < RISE_SECONDS ? 0.9 * (1 - smoothstep(ramp(life, 1.3, 1.2))) : 0);
    rig.update(delta);

    const sunk = fallen < 0 ? 0 : smoothstep(ramp(fallen, CRUMBLE_SECONDS - 0.5, 0.5));
    node.position.copy(at);
    node.position.y -= sunk * 0.6;
    node.rotation.y = state.yaw;
    node.scale.setScalar(DEAD_SCALE * (1 - sunk * 0.3));

    // Scooped up off the ground as it stands, and dropped back on it as it falls.
    const mount = mounts.get(playerId);
    if (seat && mount) {
      seat.updateWorldMatrix(true, false);
      seatAt.setFromMatrixPosition(seat.matrixWorld).sub(at);
      seatAt.y -= SEAT_TOP;
      const up = smoothstep(ramp(life, LIFTED_AT, LIFT_SECONDS));
      const dropped = fallen < 0 ? 0 : ramp(fallen, 0.12, 0.5) ** 2;
      mount.offset.copy(seatAt).multiplyScalar(up * (1 - dropped));
      mount.yaw = state.yaw;
      mount.seated = up > 0.55 && dropped < 0.9;
    }

    state.untilStep -= moving ? delta * Math.max(0.9, state.pace / (STRIDE * DEAD_SCALE)) : 0;
    if (moving && state.untilStep <= 0) {
      state.untilStep = FOOTFALL_SECONDS;
      state.left = -state.left;
      for (const [aside, ahead] of [
        [1.15, 0.45],
        [-0.5, 0.1],
      ] as const) {
        const puff = puffs.current[state.puff++ % PUFFS]!;
        puff.since = now;
        const across = aside * state.left * DEAD_SCALE;
        puff.at.set(
          at.x + Math.cos(state.yaw) * across + Math.sin(state.yaw) * ahead * DEAD_SCALE,
          at.y,
          at.z - Math.sin(state.yaw) * across + Math.cos(state.yaw) * ahead * DEAD_SCALE,
        );
      }
    }
    puffs.current.forEach((puff, index) => {
      const t = (now - puff.since) / PUFF_SECONDS;
      dust.set(index, puff.at.x, puff.at.y + 0.2 + t * 0.5, puff.at.z, 0.8 + t * 1.5, t < 1 ? 0.5 * (1 - t) : 0);
    });
    dust.commit(now);
  });

  const here = figures.get(playerId);
  return (
    <>
      <group ref={root} scale={1e-3}>
        <primitive object={rig.model} />
        <BeastShadow size={3.4} />
      </group>
      <primitive object={dust.mesh} />
      {rising && here && <GraveBurst at={[here.x, here.y, here.z]} size={2} bones={16} />}
      {falling && here && <GraveBurst at={[here.x, here.y, here.z]} size={1.9} bones={10} delay={0.5} />}
    </>
  );
}
