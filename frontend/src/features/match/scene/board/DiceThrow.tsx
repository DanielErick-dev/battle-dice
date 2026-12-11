"use client";

import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { Color, Euler, Quaternion, Vector3, type Group } from "three";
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

interface DicePalette {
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

const PIP_MESHES = Object.entries(FACES).flatMap(([value, { normal, u, v }]) =>
  (PIPS[Number(value)] ?? []).map((cell) => {
    const column = (cell % 3) - 1;
    const row = Math.floor(cell / 3) - 1;
    const position = normal
      .clone()
      .multiplyScalar(HALF + 0.002)
      .addScaledVector(u, column * PIP_SPACING)
      .addScaledVector(v, -row * PIP_SPACING);
    const rotation = new Euler().setFromQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), normal));
    return {
      key: `${value}:${cell}`,
      position: position.toArray(),
      rotation,
      red: value === "1",
    };
  }),
);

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
      <RoundedBox args={[SIZE, SIZE, SIZE]} radius={0.09} smoothness={4} castShadow>
        <meshStandardMaterial color={palette.body} roughness={0.6} metalness={0} />
      </RoundedBox>
      {PIP_MESHES.map(({ key, position, rotation, red }) => (
        <mesh key={key} position={position} rotation={rotation}>
          <circleGeometry args={[SIZE * (red ? 0.12 : 0.085), 20]} />
          <meshStandardMaterial color={red ? palette.ace : palette.pip} emissive={palette.glow} roughness={0.5} />
        </mesh>
      ))}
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
