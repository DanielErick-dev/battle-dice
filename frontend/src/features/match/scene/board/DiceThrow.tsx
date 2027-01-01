"use client";

import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { CircleGeometry, Color, Euler, Matrix4, Quaternion, Vector3, type BufferGeometry, type Group } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { RealmKind } from "@/game/domain/types";
import { PIPS } from "../../diceFaces";
import { TILE_HEIGHT, type Vec3 } from "@/features/shared/board/boardLayout";
import { smoothstepBetween } from "@/features/characters/shared/easing";
import { bounceAt, FACES, heightAt, impactStrength, restingRotation, THROW_SECONDS, vanishAt } from "./diceMotion";

const SIZE = 0.8;
const HALF = SIZE / 2;
const PIP_SPACING = SIZE * 0.27;
const REST_Y = TILE_HEIGHT / 2 + HALF;
/** Where the die is released, relative to its landing spot (towards the camera, to the left). */
const THROW_FROM = new Vector3(-2.4, 2.4, 2.2);

export interface DicePalette {
  body: string;
  pip: string;
  /** The single pip on the 1. */
  ace: string;
  /** Pips lit past 1.0 glow through the bloom pass; black for none. */
  glow: Color;
}

/** Ivory below pure white: under the day sun a whiter body crosses the bloom threshold and its halo swallows the pips. */
const IVORY = "#cfc7b6";

/** Ivory reads on the night sea and lava; over bright celestial clouds it turns lapis so it doesn't wash out. */
const PALETTES: Readonly<Record<"mortal" | RealmKind, DicePalette>> = {
  mortal: {
    body: IVORY,
    pip: "#18181b",
    ace: "#c1121f",
    glow: new Color(0, 0, 0),
  },
  infernal: {
    body: IVORY,
    pip: "#18181b",
    ace: "#c1121f",
    glow: new Color(0, 0, 0),
  },
  celestial: {
    body: "#1b2456",
    pip: "#ffd87a",
    ace: "#ffe9b0",
    glow: new Color("#ffc94a").multiplyScalar(1.4),
  },
};

/** The pips of the faces `values`, as one geometry lying just over the body. */
function pipGeometry(values: readonly number[], radius: number): BufferGeometry {
  const discs = values.flatMap((value) => {
    const face = FACES[value];
    if (!face) return [];
    const { normal, u, v } = face;
    const turn = new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), normal);
    return (PIPS[value] ?? []).map((cell) => {
      const column = (cell % 3) - 1;
      const row = Math.floor(cell / 3) - 1;
      const position = normal
        .clone()
        .multiplyScalar(HALF + 0.002)
        .addScaledVector(u, column * PIP_SPACING)
        .addScaledVector(v, -row * PIP_SPACING);
      return new CircleGeometry(radius, 20).applyMatrix4(new Matrix4().compose(position, turn, new Vector3(1, 1, 1)));
    });
  });
  return mergeGeometries(discs);
}

const ACE = pipGeometry([1], SIZE * 0.12);
const DOTS = pipGeometry([2, 3, 4, 5, 6], SIZE * 0.085);

/** A die's body and pips, `SIZE` across. */
export function DieBody({ palette }: { palette: DicePalette }) {
  return (
    <>
      <RoundedBox args={[SIZE, SIZE, SIZE]} radius={0.09} smoothness={4} castShadow>
        <meshStandardMaterial color={palette.body} roughness={0.6} metalness={0} />
      </RoundedBox>
      <mesh geometry={DOTS}>
        <meshStandardMaterial color={palette.pip} emissive={palette.glow} roughness={0.5} />
      </mesh>
      <mesh geometry={ACE}>
        <meshStandardMaterial color={palette.ace} emissive={palette.glow} roughness={0.5} />
      </mesh>
    </>
  );
}

interface Throw {
  id: number;
  startedAt: number;
  from: Vector3;
  to: Vector3;
  startRotation: Quaternion;
  spinAxis: Vector3;
  spinTurns: number;
  finalRotation: Quaternion;
  bounce: number;
}

interface DiceThrowProps {
  roll: { id: number; value: number } | null;
  /** Where the die comes to rest (on the ground under it). */
  landing: Vec3;
  /** Called on each impact with its strength, 1 for the first. */
  onImpact: (strength: number) => void;
  /** The world the die is thrown in, which sets its colours. */
  realm: RealmKind | null;
}

/** Animated, not simulated, so the die always lands on the value the engine decided. */
export function DiceThrow({ roll, landing, onImpact, realm }: DiceThrowProps) {
  const palette = PALETTES[realm ?? "mortal"];
  const group = useRef<Group>(null);
  const current = useRef<Throw | null>(null);
  const scratch = useRef({
    spin: new Quaternion(),
    turn: new Quaternion(),
    position: new Vector3(),
  });

  useFrame(({ clock }) => {
    const node = group.current;
    if (!node) return;
    const now = clock.elapsedTime;

    if (roll && roll.id !== current.current?.id) current.current = startThrow(roll, landing, now);
    const active = current.current;
    if (!active) {
      node.visible = false;
      return;
    }

    const elapsed = now - active.startedAt;
    const progress = Math.min(1, elapsed / THROW_SECONDS);
    const { bounce, local } = bounceAt(elapsed);
    if (bounce > active.bounce) {
      active.bounce = bounce;
      onImpact(impactStrength(bounce));
    }

    const glide = 1 - (1 - progress) ** 3;
    const { position, spin, turn } = scratch.current;
    position.lerpVectors(active.from, active.to, glide);
    position.y = active.to.y + heightAt(bounce, local, active.from.y - active.to.y);

    turn.setFromAxisAngle(active.spinAxis, active.spinTurns * Math.PI * 2 * glide);
    spin.copy(active.startRotation).multiply(turn);
    node.quaternion.slerpQuaternions(spin, active.finalRotation, smoothstepBetween(0.55, 1, progress));
    node.position.copy(position);

    const vanish = vanishAt(elapsed);
    node.scale.setScalar(1 - vanish);
    node.visible = vanish < 1;
  });

  return (
    <group ref={group} visible={false}>
      <DieBody palette={palette} />
    </group>
  );
}

function startThrow(roll: { id: number; value: number }, landing: Vec3, now: number): Throw {
  // Resting on whatever the landing spot's height is (realm tracks sit above the board).
  const to = new Vector3(landing[0], landing[1] + REST_Y, landing[2]);
  return {
    id: roll.id,
    startedAt: now,
    from: to.clone().add(THROW_FROM),
    to,
    startRotation: new Quaternion().setFromEuler(
      new Euler(Math.random() * Math.PI * 2, Math.random() * Math.PI * 2, Math.random() * Math.PI * 2),
    ),
    spinAxis: new Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(),
    spinTurns: 2 + Math.random() * 1.5,
    finalRotation: restingRotation(roll.value, Math.random() * Math.PI * 2),
    bounce: 0,
  };
}
