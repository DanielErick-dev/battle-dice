"use client";

import { Sparkles } from "@/features/shared/three/Sparkles";
import { enableKtx2 } from "@/features/shared/three/ktx2";
import { boundLoosely } from "@/features/shared/three/looseBounds";
import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Mesh, MeshStandardMaterial, SkinnedMesh, Vector3, type AnimationClip, type Group, type Object3D } from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { clipPlayer } from "../core/clipPlayer";
import { PROPS } from "../core/props";
import { BEAST_MS, PUNCH_LANDS_SECONDS } from "../morwen/beastTiming";
import { punchedAt } from "../morwen/jawHold";
import { turned } from "../morwen/prowl";
import { BlackFire, type Fire } from "./BlackFire";
import { FireLight } from "./FireLight";
import { spiritMaterials, spiritUniforms } from "./susanooSpirit";

/** How much bigger than its Meshy export the Susanoo bust is drawn. */
const SCALE = 2.5;
/** Raised over her so it towers over the tile instead of spreading across her neighbours. */
const CENTRE: [number, number, number] = [0, 2.9, -0.3];
/** How far below its place it rises from as it takes form, and how long it climbs. */
const RISE_DEPTH = 1.6;
const CLIMB_SECONDS = 1.1;
/** The clips' lengths (scripts/blender/beasts/susanoo.py). */
const RISE_SECONDS = 2.6;
const STRIKE_SECONDS = 1.5;
/** Seconds into the wolf's run at her when the fist is drawn back, to land as it leaps in. */
const PUNCH_FROM = (BEAST_MS.runUp + BEAST_MS.lunge) / 1000 - PUNCH_LANDS_SECONDS;
const at = new Vector3();
/** Per second: how fast it burns away once the armour is gone. */
const FADE_RATE = 0.9;
const ROAR = { from: 0.9, to: 2.1 };

/** The fire it stands in, round her feet. */
const FOOTING: readonly Fire[] = (
  [
    [-0.75, -0.55, 0.9, 1.5],
    [0.75, -0.55, 0.9, 1.6],
    [0, -0.95, 1.2, 1.9],
    [-1, 0.1, 0.7, 0.95],
    [1, 0.1, 0.7, 1],
    [-0.6, 0.65, 0.55, 0.6],
    [0.6, 0.65, 0.55, 0.65],
  ] as const
).map(([x, z, width, height]) => ({ at: [x, 0, z], width, height }));

enableKtx2();

type SusanooClip = "idle" | "rise" | "strike" | "punch" | "fade";

function buildSpirit(scene: Object3D, animations: readonly AnimationClip[]) {
  const model = cloneSkinned(scene);
  const uniforms = spiritUniforms();
  const skins: SkinnedMesh[] = [];
  model.traverse((node) => {
    if (node instanceof SkinnedMesh) skins.push(node);
  });
  const materials = skins.map((skin) => spiritMaterials(skin.material as MeshStandardMaterial, uniforms));
  skins.forEach((skin, index) => {
    const { body, depth } = materials[index]!;
    const shell = new SkinnedMesh(skin.geometry, depth);
    shell.bind(skin.skeleton, skin.bindMatrix);
    skin.parent!.add(shell);
    skin.material = body;
    // Drawn after her, so she shows through it.
    shell.renderOrder = 2;
    skin.renderOrder = 3;
    for (const drawn of [skin, shell] as Mesh[]) {
      drawn.castShadow = false;
      boundLoosely(drawn);
    }
  });
  const player = clipPlayer<SusanooClip>(model, animations);
  return {
    model,
    uniforms,
    play: player.play,
    update: player.update,
    release() {
      player.release();
      for (const { body, depth } of materials) [body, depth].forEach((material) => material.dispose());
    },
  };
}

/**
 * Kage's Susanoo over her: it climbs out of black fire roaring, breathes and keeps watch, and burns away when the armour
 * ends. A new `strike` makes it sweep its arm at whoever came too close; a new `punch`, turn on the wolf running at
 * `ownerId` and drive its fist into it.
 */
export function Susanoo({
  active,
  strike = null,
  punch = null,
  ownerId = "",
}: {
  active: boolean;
  strike?: number | null;
  punch?: number | null;
  ownerId?: string;
}) {
  const { scene, animations } = useGLTF(PROPS.susanoo);
  const spirit = useMemo(() => buildSpirit(scene, animations), [scene, animations]);
  useEffect(() => () => spirit.release(), [spirit]);
  const shown = useRef(spirit);
  useEffect(() => void (shown.current = spirit), [spirit]);

  const root = useRef<Group>(null);
  const body = useRef<Group>(null);
  /** Seconds since it was called up, and since it last struck. */
  const age = useRef(0);
  const struck = useRef<{ id: number | null; ago: number }>({ id: strike, ago: Infinity });
  const punched = useRef<{ id: number | null; ago: number }>({ id: punch, ago: Infinity });
  const yaw = useRef(0);
  /** How strong it is: whole at once when called, burning out once gone. */
  const power = useRef(0);
  const calls = useRef(0);

  useFrame(({ clock }, delta) => {
    const { uniforms, play, update } = shown.current;
    if (active && (power.current === 0 || age.current === 0)) {
      age.current = 0;
      calls.current += 1;
    }
    if (active) age.current += delta;
    power.current = active ? Math.min(1, power.current + delta * 2.2) : Math.max(0, power.current - delta * FADE_RATE);
    if (root.current) root.current.visible = power.current > 0.005;
    if (power.current === 0) {
      age.current = 0;
      return;
    }

    if (struck.current.id !== strike) struck.current = { id: strike, ago: strike === null ? Infinity : 0 };
    else struck.current.ago += delta;
    if (punched.current.id !== punch) punched.current = { id: punch, ago: punch === null ? Infinity : -PUNCH_FROM };
    else punched.current.ago += delta;
    const swing = punched.current.ago;
    if (!active) play("fade", { once: true, fade: 0.3 });
    else if (age.current < RISE_SECONDS - 0.25) play("rise", { once: true, fade: 0 }, calls.current);
    else if (struck.current.ago < STRIKE_SECONDS - 0.2) play("strike", { once: true, fade: 0.12 }, strike);
    else if (swing >= 0 && swing < STRIKE_SECONDS - 0.2) play("punch", { once: true, fade: 0.12 }, punch);
    else play("idle", { fade: 0.45 });
    const wolf = swing < STRIKE_SECONDS + 0.4 ? punchedAt.get(ownerId) : undefined;
    let facing = 0;
    if (wolf && root.current?.parent) {
      root.current.parent.worldToLocal(at.copy(wolf));
      facing = Math.atan2(at.x, at.z);
    }
    yaw.current = turned(yaw.current, facing, delta * 7);
    if (body.current) body.current.rotation.y = yaw.current;
    update(delta);

    const climb = 1 - (1 - Math.min(1, age.current / CLIMB_SECONDS)) ** 3;
    if (body.current) body.current.position.y = -(1 - climb) * RISE_DEPTH + Math.sin(clock.elapsedTime * 1.05) * 0.05;
    const roaring = age.current > ROAR.from && age.current < ROAR.to ? 1 : 0;
    const striking = struck.current.ago < 0.7 || (swing > 0 && swing < 0.9) ? 1 : 0;
    uniforms.uTime.value = clock.elapsedTime;
    uniforms.uFormed.value = active ? Math.min(1, age.current / CLIMB_SECONDS) : power.current;
    uniforms.uHeat.value += (1 + 0.9 * roaring + 0.7 * striking - uniforms.uHeat.value) * Math.min(1, delta * 6);
  });

  return (
    <group ref={root} visible={false}>
      <group ref={body}>
        <primitive object={spirit.model} scale={SCALE} position={CENTRE} />
      </group>
      <group position-y={0.03}>
        <FireLight radius={2.4} power={power} />
      </group>
      <BlackFire fires={FOOTING} power={power} renderOrder={1} />
      <Sparkles count={26} scale={[3.4, 3.6, 2.4]} position={[0, 2.3, -0.4]} size={3} speed={1.1} color="#ff3a2e" />
    </group>
  );
}
