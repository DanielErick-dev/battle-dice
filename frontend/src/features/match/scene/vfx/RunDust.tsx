"use client";

import { useFrame } from "@react-three/fiber";
import { use, useRef, type RefObject } from "react";
import {
  Color,
  DoubleSide,
  Euler,
  Matrix4,
  Quaternion,
  Vector3,
  type Group,
  type InstancedMesh,
  type MeshStandardMaterial,
} from "three";
import { jitter } from "@/features/characters/shared/hash";
import { AmongTreesContext } from "../environment/shared/detail";
import { worldNow } from "../environment/world/now";

const PUFFS = 12;
/** Seconds between footfalls at a full run (legs slowing with the stride space them out). */
const STEP_SECONDS = 0.26;
/** A dry puff hangs a while; a splash on wet ground is quick and low. */
const PUFF_SECONDS = 0.75;
const SPLASH_SECONDS = 0.4;
/** World units: how far a foot lands off the figure's line, how high a puff drifts and how big it grows. */
const FOOT_SPREAD = 0.16;
const DRIFT = 0.22;
const PUFF_SIZE = 0.3;
const DUST = new Color("#8f8372");
const WATER = new Color("#c9dde8");
/** Leaves kicked up on the island: how many in flight at most, the share of footfalls that throw one, and gravity. */
const LEAVES = 10;
const LEAF_CHANCE = 0.4;
const LEAF_SECONDS = 1.5;
const LEAF_GRAVITY = 2.4;
const LEAF_SIZE = 0.11;
const LEAF_COLOURS = ["#5d6b2f", "#7a5a2a", "#8c7a3a", "#4f5e2c"].map((hex) => new Color(hex));

const scratch = {
  matrix: new Matrix4(),
  spot: new Vector3(),
  size: new Vector3(),
  side: new Vector3(),
  still: new Quaternion(),
  turn: new Quaternion(),
  euler: new Euler(),
};

/** Where a kicked leaf is `seconds` after leaving the ground: thrown up and out, then see-sawing down. */
export function leafFlight(velocity: Vector3, seconds: number, out: Vector3): Vector3 {
  // Air drag: the throw is spent quickly and the leaf drifts down slowly.
  const spent = (1 - Math.exp(-seconds * 3)) / 3;
  const fall = Math.max(-0.02, velocity.y * spent - 0.5 * LEAF_GRAVITY * 0.35 * seconds * seconds);
  const swing = Math.sin(seconds * 9) * 0.06 * Math.min(1, seconds * 2);
  return out.set(velocity.x * spent + swing, fall, velocity.z * spent);
}

/** Each footfall while running: a puff of dust (a splash when the ground is wet), now and then a leaf on the island. */
export function RunDust({ stride }: { stride: RefObject<number> }) {
  const amongTrees = use(AmongTreesContext);
  const anchor = useRef<Group>(null);
  const mesh = useRef<InstancedMesh>(null);
  const leafMesh = useRef<InstancedMesh>(null);
  const material = useRef<MeshStandardMaterial>(null);
  const trail = useRef({
    last: new Vector3(),
    heading: new Vector3(0, 0, 1),
    untilStep: 0,
    foot: 1,
    steps: 0,
    next: 0,
    nextLeaf: 0,
    puffs: Array.from({ length: PUFFS }, () => ({ at: new Vector3(), born: -Infinity, scale: 0, wet: 0 })),
    leaves: Array.from({ length: LEAVES }, () => ({
      at: new Vector3(),
      velocity: new Vector3(),
      born: -Infinity,
      spin: new Vector3(),
    })),
  });

  useFrame(({ clock }, delta) => {
    const holder = anchor.current;
    const dust = mesh.current;
    const leaves = leafMesh.current;
    if (!holder || !dust || !leaves) return;
    const state = trail.current;
    const now = clock.elapsedTime;
    const here = holder.getWorldPosition(scratch.spot);
    const moved = scratch.size.subVectors(here, state.last);
    moved.y = 0;
    if (moved.lengthSq() > 1e-6) state.heading.copy(moved).normalize();
    state.last.copy(here);
    const wet = worldNow.wetness;
    material.current?.color.copy(DUST).lerp(WATER, wet);

    const pace = stride.current ?? 0;
    if (pace > 0 && delta > 0) {
      state.untilStep -= delta * pace;
      if (state.untilStep <= 0) {
        state.untilStep += STEP_SECONDS;
        state.foot *= -1;
        state.steps += 1;
        const puff = state.puffs[state.next]!;
        state.next = (state.next + 1) % PUFFS;
        // Off to the side of the stepping foot, a little behind it.
        const side = scratch.side.set(state.heading.z, 0, -state.heading.x).multiplyScalar(FOOT_SPREAD * state.foot);
        puff.at.copy(here).addScaledVector(state.heading, -0.1).add(side);
        puff.born = now;
        puff.wet = wet;
        puff.scale = (0.7 + 0.3 * pace) * (0.8 + jitter(state.steps, 4) * 0.4);
        // Dry leaves only: wet ones stick to the ground.
        if (amongTrees && wet < 0.4 && jitter(state.steps, 7) < LEAF_CHANCE) {
          const leaf = state.leaves[state.nextLeaf]!;
          state.nextLeaf = (state.nextLeaf + 1) % LEAVES;
          leaf.at.copy(puff.at);
          const out = 0.6 + jitter(state.steps, 8) * 0.8;
          leaf.velocity
            .copy(side)
            .normalize()
            .multiplyScalar(out)
            .addScaledVector(state.heading, -0.4)
            .setY(1.6 + jitter(state.steps, 9) * 1.2);
          leaf.spin.set(
            jitter(state.steps, 10) * 9 - 4.5,
            jitter(state.steps, 11) * 6,
            jitter(state.steps, 12) * 9 - 4.5,
          );
          leaf.born = now;
        }
      }
    } else state.untilStep = 0;

    state.puffs.forEach(({ at, born, scale, wet: soaked }, index) => {
      const life = PUFF_SECONDS + (SPLASH_SECONDS - PUFF_SECONDS) * soaked;
      const age = (now - born) / life;
      const alive = age >= 0 && age < 1;
      const grow = alive ? (0.35 + 0.65 * Math.sqrt(age)) * (1 - age ** 3) * scale : 0;
      // A splash fans out flat and low; dust billows up.
      scratch.spot.set(at.x, at.y + 0.05 + DRIFT * age * (1 - soaked * 0.8), at.z);
      scratch.size.set(1, 1 - soaked * 0.6, 1).multiplyScalar(Math.max(0.0001, grow * PUFF_SIZE * (1 + soaked * 0.3)));
      dust.setMatrixAt(index, scratch.matrix.compose(scratch.spot, scratch.still, scratch.size));
    });
    dust.instanceMatrix.needsUpdate = true;

    state.leaves.forEach(({ at, velocity, born, spin }, index) => {
      const seconds = now - born;
      const alive = seconds >= 0 && seconds < LEAF_SECONDS;
      leafFlight(velocity, Math.max(0, seconds), scratch.spot).add(at);
      scratch.turn.setFromEuler(scratch.euler.set(spin.x * seconds, spin.y * seconds, spin.z * seconds));
      const size = alive ? LEAF_SIZE * Math.min(1, (LEAF_SECONDS - seconds) * 4) : 0.0001;
      scratch.size.setScalar(Math.max(0.0001, size));
      leaves.setMatrixAt(index, scratch.matrix.compose(scratch.spot, scratch.turn, scratch.size));
    });
    leaves.instanceMatrix.needsUpdate = true;
  });

  return (
    <group ref={anchor}>
      {/* Laid out in world space (puffs stay where the foot landed), so the token's own moves don't carry them. */}
      <instancedMesh
        ref={(instanced) => {
          mesh.current = instanced;
          if (instanced) instanced.matrixWorldAutoUpdate = false;
        }}
        args={[undefined, undefined, PUFFS]}
        frustumCulled={false}
      >
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial ref={material} color={DUST} roughness={1} transparent opacity={0.32} depthWrite={false} />
      </instancedMesh>
      <instancedMesh
        ref={(instanced) => {
          leafMesh.current = instanced;
          if (!instanced) return;
          instanced.matrixWorldAutoUpdate = false;
          for (let index = 0; index < LEAVES; index++)
            instanced.setColorAt(index, LEAF_COLOURS[index % LEAF_COLOURS.length]!);
        }}
        args={[undefined, undefined, LEAVES]}
        frustumCulled={false}
      >
        <planeGeometry args={[1, 0.55]} />
        <meshStandardMaterial roughness={0.9} side={DoubleSide} />
      </instancedMesh>
    </group>
  );
}
