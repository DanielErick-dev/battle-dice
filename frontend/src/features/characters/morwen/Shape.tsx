"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Vector3, type Group } from "three";
import type { BeastKind } from "@/game/domain/characters/morwen/types";
import { FIGURE_HEIGHT } from "../core/figure";
import { approach, smoothstep } from "../shared/easing";
import { useAge } from "@/features/shared/three/useAge";
import type { Figures } from "./beastAct";
import { EYES, useBeastRig } from "./beastRig";
import { BEAST_SCALE } from "./beastScale";
import { BeastShadow } from "./BeastShadow";
import { facingTo, turned } from "./prowl";
import { Silk } from "./strands";

/** A little smaller than the beasts themselves: it's still her. */
const HER_SIZE = 0.8;
const GROW_SECONDS = 0.45;
/** Slower than this she's standing still, whatever the smoothing leaves. */
const STILL = 0.4;
const step = new Vector3();
const hold = new Vector3();
const grip = new Vector3();

interface ShapeProps {
  kind: BeastKind;
  playerId: string;
  figures: Figures;
  /** Which way she faces standing still. */
  heading: number;
  /** As a spider, clung to this one's back by a thread. */
  clungTo: string | null;
}

/** Morwen herself as one of her beasts, in place of her figure and following it wherever it goes. */
export function Shape({ kind, playerId, figures, heading, clungTo }: ShapeProps) {
  const rig = useBeastRig(kind);
  const root = useRef<Group>(null);
  const born = useAge();
  const motion = useRef({ last: null as Vector3 | null, yaw: heading, pace: 0 });
  const silk = useMemo(() => new Silk("#e8b4b4", 0.3), []);
  useEffect(() => () => silk.dispose(), [silk]);

  useFrame(({ clock }, frame) => {
    const node = root.current;
    const at = figures.get(playerId);
    if (!node || !at) return;
    const state = motion.current;
    const delta = Math.min(frame, 0.05);
    const life = born(clock.elapsedTime);
    state.last ??= at.clone();
    step.subVectors(at, state.last).setY(0);
    const speed = delta > 0 ? step.length() / delta : 0;
    state.pace = approach(state.pace, speed, 12, delta);
    if (speed > STILL) state.yaw = turned(state.yaw, Math.atan2(step.x, step.z), delta * 12);
    else state.yaw = turned(state.yaw, heading, delta * 4);
    state.last.copy(at);
    const moving = state.pace > STILL;
    if (kind === "wolf") rig.play(moving ? "run" : life < 1.6 ? "howl" : "idle", { speed: moving ? 1.05 : 1 });
    else if (kind === "spider") rig.play(moving ? "walk" : "idle", { speed: moving ? 1.8 : 1 });
    else rig.play(moving ? "leap" : "idle", { speed: 0.9 });
    rig.eyes(kind === "frog" ? EYES.brooding : EYES.hungry, delta);
    rig.update(delta);
    const size = BEAST_SCALE[kind] * HER_SIZE * smoothstep(Math.min(1, life / GROW_SECONDS));
    node.position.copy(at);
    node.rotation.y = state.yaw;
    node.scale.setScalar(Math.max(1e-3, size));

    const host = clungTo ? figures.get(clungTo) : undefined;
    silk.begin();
    if (host) {
      state.yaw = turned(state.yaw, facingTo(at, host), delta * 8);
      silk.wrap(host, FIGURE_HEIGHT, 3, 0.6);
      hold.copy(host).setY(host.y + FIGURE_HEIGHT * 0.45);
      grip.copy(at).setY(at.y + 0.8);
      silk.thread(grip, hold, { sag: 0.2, threads: 3, spread: 0.35, thickness: 0.018 }, clock.elapsedTime);
    }
    silk.end();
  });

  return (
    <>
      <group ref={root} scale={1e-3}>
        <primitive object={rig.model} />
        <BeastShadow size={4.4} />
      </group>
      <primitive object={silk.lines} />
      <primitive object={silk.loops} />
    </>
  );
}
